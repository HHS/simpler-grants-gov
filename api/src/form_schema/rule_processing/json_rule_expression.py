"""Run ``$``-JSON expressions in pre-population rules, and build the common model.

The ``expression`` rule reads the form's own answers:

    {"rule": "expression", "expression": {"$sum": [...]}, "result": "money", "order": 2}

The ``prefill`` rule reads the form's sources (``build_sources`` in
``json_rule_field_population``):

    {"rule": "prefill", "expression": {"$get": "common.research.animals_used"}}

Both write the result. When the expression gives no value, ``expression`` removes the field
and ``prefill`` leaves its saved answer as it is. ``result``
sets how a number is written: ``money`` (a two-place string, ``"50.00"``), ``integer``, or
``number``, and applies to each item of a list result.

Rule processing imports the expression engine only in this module.
"""

import logging
import re
from decimal import Decimal
from typing import Any

from src.db.models.competition_models import ApplicationForm
from src.form_schema.expression import MISSING, ExpressionError, evaluate, holds, to_json
from src.form_schema.rule_processing.json_rule_context import JsonRule, JsonRuleContext
from src.services.xml_generation.expression_transforms import registered_transforms
from src.services.xml_generation.value_transformers import ValueTransformationError
from src.util.decimal_util import quantize_decimal
from src.util.dict_util import get_nested_value

logger = logging.getLogger(__name__)

# A path step that selects an array item: "lines[0]"
_ARRAY_ITEM_STEP = re.compile(r".*\[[0-9]+\]$")

# A decimal string a numeric result reads as a number: "12", "-3.50"
_DECIMAL_STRING = re.compile(r"-?\d+(\.\d+)?")

# Errors from an expression that can't be evaluated, logged instead of raised
_EVALUATION_ERRORS = (ExpressionError, ValueTransformationError)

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
    """Return whether a condition holds for the rule's field, read like an ``expression``
    rule. Log an expression error and return ``default``."""
    try:
        scope = get_item_scope(context.json_data, json_rule.path)
        return holds(condition, context.json_data, scope=scope, transforms=registered_transforms())
    except _EVALUATION_ERRORS:
        logger.warning(
            "Failed to evaluate rule condition",
            exc_info=True,
            extra=context.get_log_context() | json_rule.get_log_context(),
        )
        return default


# =============================================================================
# COMMON MODEL
# =============================================================================


def build_common(application_form: ApplicationForm) -> dict[str, Any]:
    """Return the common model for a form, built from the forms in its ``prefill_sources``.

    Each listed form the application has is mapped through its ``common_mapping``. Each field
    comes from the first form with a value, and a list comes whole from one form.
    """
    form_ids = application_form.form.prefill_sources or []
    others = {
        other.form_id: other
        for other in application_form.application.application_forms
        if other is not application_form
    }

    common: dict[str, Any] = {}
    for form_id in form_ids:
        source = others.get(form_id)
        if source is None or source.form.common_mapping is None:
            continue
        try:
            mapped = map_to_common(source.form.common_mapping, source.application_response)
        except _EVALUATION_ERRORS:
            logger.exception(
                "Failed to map form answers to the common model",
                extra={"application_form_id": source.application_form_id, "form_id": form_id},
            )
            continue
        common = _fill_missing(common, mapped)
    return common


def map_to_common(common_mapping: dict[str, Any], answers: dict[str, Any] | None) -> dict:
    """Return a form's answers mapped through its ``common_mapping``, whose ``root`` is a
    structure shaped like the common model."""
    mapped = evaluate(common_mapping["root"], answers or {}, transforms=registered_transforms())
    return to_json(mapped) if isinstance(mapped, dict) else {}


def dependent_application_forms(application_form: ApplicationForm) -> list[ApplicationForm]:
    """Return the other forms in the application that list this form in ``prefill_sources``."""
    return [
        other
        for other in application_form.application.application_forms
        if other is not application_form
        and application_form.form_id in (other.form.prefill_sources or [])
    ]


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
    except _EVALUATION_ERRORS:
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
        # Write each item of a list result the same way, and keep items with no value as None.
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


def _fill_missing(base: dict[str, Any], other: dict[str, Any]) -> dict[str, Any]:
    """Return ``base`` with the fields it lacks taken from ``other``, object by object."""
    merged = dict(base)
    for key, value in other.items():
        if key not in merged:
            merged[key] = value
        elif isinstance(merged[key], dict) and isinstance(value, dict):
            merged[key] = _fill_missing(merged[key], value)
    return merged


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
