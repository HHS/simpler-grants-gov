"""Run ``$``-JSON expressions in pre-population rules.

The ``expression`` rule reads the form's own answers and writes the result:

    {"rule": "expression", "expression": {"$sum": [...]}, "result": "money", "order": 2}

``result`` sets how a number is written: ``money`` (a two-place string, ``"50.00"``),
``integer``, or ``number``, and applies to each item of a list result. When the expression
gives no value, the field is removed. The ``prefill`` rule (``json_rule_prefill``) uses
``evaluate_rule`` to read the form's sources instead.

Rule processing imports the expression engine only in this module and ``json_rule_prefill``.
"""

import logging
import re
from collections.abc import Callable
from decimal import Decimal
from typing import Any

from src.form_schema.expression import MISSING, ExpressionError, evaluate, holds, to_json
from src.form_schema.rule_processing.json_rule_context import JsonRule, JsonRuleContext
from src.services.xml_generation.expression_transforms import registered_transforms
from src.services.xml_generation.value_transformers import ValueTransformationError
from src.util.decimal_util import quantize_decimal
from src.util.dict_util import get_nested_value

logger = logging.getLogger(__name__)

# A path step that selects an array item: "lines[0]"
_ARRAY_ITEM_STEP = re.compile(r".*\[[0-9]+\]$")

# Match a decimal string for a numeric result: "12", "-3.50"
_DECIMAL_STRING = re.compile(r"-?\d+(\.\d+)?")

# Signature of a pre-population rule function, which returns the field's value
PopulationRule = Callable[[JsonRuleContext, JsonRule], Any]

# Errors from an expression that can't be evaluated, logged instead of raised
EVALUATION_ERRORS = (ExpressionError, ValueTransformationError)

# =============================================================================
# RULES
# =============================================================================


def evaluate_expression(context: JsonRuleContext, json_rule: JsonRule) -> Any:
    """Evaluate the rule's expression against the form's answers.

    Inside ``gg_type: "array"``, paths are read from the array item that contains the field,
    and ``$$INPUT.`` paths from the whole form.
    """
    scope = get_item_scope(context.json_data, json_rule.path)
    return evaluate_rule(context, json_rule, context.json_data, scope)


def condition_holds(
    context: JsonRuleContext, json_rule: JsonRule, condition: Any, default: bool
) -> bool:
    """Return whether ``condition`` is true for the rule's field. Inside ``gg_type: "array"``,
    read paths from the array item that contains the field. Log an expression error and return
    ``default``."""
    try:
        scope = get_item_scope(context.json_data, json_rule.path)
        return holds(condition, context.json_data, scope=scope, transforms=registered_transforms())
    except EVALUATION_ERRORS:
        logger.warning(
            "Failed to evaluate rule condition",
            exc_info=True,
            extra=context.get_log_context() | json_rule.get_log_context(),
        )
        return default


def rule_when_holds(context: JsonRuleContext, json_rule: JsonRule, default: bool = True) -> bool:
    """Return whether the rule's ``when`` condition is true. Return True without ``when``, and
    ``default`` when the condition can't be evaluated."""
    condition = json_rule.rule.get("when")
    if condition is None:
        return True
    return condition_holds(context, json_rule, condition, default=default)


def only_when(rule_func: PopulationRule) -> PopulationRule:
    """Return ``rule_func`` with a ``when`` check. When the condition is false, return the
    field's current answer, which leaves the answer unchanged."""

    def run(context: JsonRuleContext, json_rule: JsonRule) -> Any:
        if not rule_when_holds(context, json_rule, default=False):
            return get_nested_value(context.json_data, json_rule.path)
        return rule_func(context, json_rule)

    return run


# Pre-population rules by code, merged into the processor's pre-population rules
EXPRESSION_RULES = {"expression": only_when(evaluate_expression)}


# =============================================================================
# HELPERS
# =============================================================================


def get_item_scope(json_data: dict, path: list[str]) -> Any:
    """Return the innermost array item on a rule's path, or ``json_data`` outside arrays.

    For the path ``["lines[1]", "costs", "total"]``, return ``json_data["lines"][1]``.
    """
    item_steps = [i for i, step in enumerate(path) if _ARRAY_ITEM_STEP.match(step)]
    if not item_steps:
        return json_data
    return get_nested_value(json_data, path[: item_steps[-1] + 1])


def evaluate_rule(
    context: JsonRuleContext, json_rule: JsonRule, data: Any, scope: Any | None = None
) -> Any:
    """Evaluate the rule's expression against ``data``, with paths read below ``scope`` when
    given, and return it as the field's value, or None to remove the field. Log an expression
    error and remove the field."""
    try:
        if "expression" not in json_rule.rule:
            raise ExpressionError("rule", "requires an expression")
        value = evaluate(
            json_rule.rule["expression"], data, scope=scope, transforms=registered_transforms()
        )
        return _write_as(value, json_rule.rule.get("result"))
    except EVALUATION_ERRORS:
        logger.warning(
            "Failed to evaluate expression rule",
            exc_info=True,
            extra=context.get_log_context() | json_rule.get_log_context(),
        )
        return None


def _write_as(value: Any, result: str | None) -> Any:
    """Return a result as the field stores it. MISSING becomes None."""
    if value is MISSING:
        return None
    if result is None:
        return to_json(value)
    if isinstance(value, list):
        # Write each item of a list result the same way, and write None for an item with no value.
        return [None if item is None else _write_as(item, result) for item in value]

    number = _to_decimal(value)
    if number is None:
        raise ExpressionError("result", f"a {result} result must be a number")
    if result == "money":
        return str(quantize_decimal(number))
    if result == "integer":
        if number != number.to_integral_value():
            raise ExpressionError("result", "an integer result must be a whole number")
        return int(number)
    if result == "number":
        return to_json(number)
    raise ExpressionError("result", f"unknown result type: {result}")


def _to_decimal(value: Any) -> Decimal | None:
    """Return a number or decimal string as a ``Decimal``, or None for anything else."""
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, Decimal)):
        return Decimal(value)
    if isinstance(value, float):
        return Decimal(str(value))
    if isinstance(value, str) and _DECIMAL_STRING.fullmatch(value.strip()):
        return Decimal(value.strip())
    return None
