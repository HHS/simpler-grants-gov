"""``$match {value, case, default?}``: the ``case`` entry for a value, or ``default``.

A string is its own key; anything else is keyed as compact JSON, so ``true`` matches
``"true"`` and ``1.0`` matches ``"1"``. A blank value (MISSING, ``null``, ``""``, or ``[]``)
gives MISSING, and a value with no case and no default is an error.
"""

import json
from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.handlers.arguments import object_argument
from src.form_schema.expression.missing import MISSING
from src.form_schema.expression.values import is_blank, is_number, to_decimal, to_json


def evaluate_match(argument: Any, context: Context) -> Any:
    argument = object_argument(argument, context, "value", "case")
    if not isinstance(argument["case"], dict):
        raise context.error("case must be an object")
    value = context.evaluate(argument["value"], "value")
    if is_blank(value):
        return MISSING
    key = _case_key(value)
    if key in argument["case"]:
        return context.evaluate(argument["case"][key], f"case.{key}")
    if "default" in argument:
        return context.evaluate(argument["default"], "default")
    raise context.error(f"no case for {key!r} and no default")


def _case_key(value: Any) -> str:
    """Return a value as a ``case`` key: a string as is, anything else as compact JSON, with a
    whole number written as an integer (``1.0`` as ``"1"``)."""
    if isinstance(value, str):
        return value
    if is_number(value):
        value = to_decimal(value)
    return json.dumps(to_json(value), separators=(",", ":"), ensure_ascii=False)
