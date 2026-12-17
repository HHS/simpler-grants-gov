"""``$compare {value, op, to}``: whether ``value op to`` holds. False when either side is
MISSING, for ``!=`` too."""

import operator
from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.handlers.arguments import object_argument
from src.form_schema.expression.missing import MISSING
from src.form_schema.expression.values import is_number, same, to_decimal

_ORDERED = {"<": operator.lt, "<=": operator.le, ">": operator.gt, ">=": operator.ge}
_OPS = {"=", "!=", "in", "contains", *_ORDERED}


def evaluate_compare(argument: Any, context: Context) -> bool:
    argument = object_argument(argument, context, "value", "op", "to")
    op = argument["op"]
    if op not in _OPS:
        raise context.error(f"unknown op: {op!r}")
    value = context.evaluate(argument["value"], "value")
    to = context.evaluate(argument["to"], "to")
    if value is MISSING or to is MISSING:
        return False

    match op:
        case "=":
            return same(value, to)
        case "!=":
            return not same(value, to)
        case "in":
            return isinstance(to, list) and any(same(value, entry) for entry in to)
        case "contains":
            return isinstance(value, list) and any(same(entry, to) for entry in value)

    # Order numbers with numbers and strings with strings, such as ISO dates.
    left, right = to_decimal(value), to_decimal(to)
    if is_number(value) and is_number(to) and left is not None and right is not None:
        return _ORDERED[op](left, right)
    if isinstance(value, str) and isinstance(to, str):
        return _ORDERED[op](value, to)
    return False
