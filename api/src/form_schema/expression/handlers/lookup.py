"""``$lookup {value, in, else?}``: the entry of ``in`` keyed by a value, or ``else``.

A string is its own key; a number or boolean is keyed as JSON writes it, so ``true`` finds
``"true"`` and ``1.0`` finds ``"1"``. The entry found is data: it isn't evaluated again. A
missing or ``null`` value, a key that isn't in ``in``, or a missing or ``null`` ``in`` gives
``else``, or MISSING without one.
"""

import json
from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.handlers.arguments import object_argument
from src.form_schema.expression.missing import MISSING
from src.form_schema.expression.values import is_number, to_decimal, to_json


def evaluate_lookup(argument: Any, context: Context) -> Any:
    """Return the entry of ``in`` keyed by ``value``, or ``else``.

    Raises:
        ExpressionError: for an object or list value, or an ``in`` that isn't an object.
    """
    argument = object_argument(argument, context, "value", "in")
    value = context.evaluate(argument["value"], "value")
    table = context.evaluate(argument["in"], "in")
    if isinstance(value, (dict, list)):
        raise context.error("value must not be an object or list")
    if table is not MISSING and table is not None and not isinstance(table, dict):
        raise context.error(f"in must be an object, not {type(table).__name__}")
    if value is not MISSING and value is not None and isinstance(table, dict):
        key = _key(value)
        if key in table:
            return table[key]
    if "else" in argument:
        return context.evaluate(argument["else"], "else")
    return MISSING


def _key(value: Any) -> str:
    """Return a value as a key of ``in``: a string as is, a number or boolean as JSON, with a
    whole number written as an integer (``1.0`` as ``"1"``)."""
    if isinstance(value, str):
        return value
    if is_number(value):
        value = to_decimal(value)
    return json.dumps(to_json(value), separators=(",", ":"), ensure_ascii=False)
