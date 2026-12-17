"""``$is {left, operator, right}``: whether ``left operator right`` holds. False when either
side is MISSING. ``operator`` is ``eq``, ``lt``, ``lte``, ``gt``, ``gte``, or ``in``; for "not equal", wrap
``eq`` in ``$not``, and for "contains", put the list on the right of ``in``."""

import operator
from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.handlers.arguments import object_argument
from src.form_schema.expression.missing import MISSING
from src.form_schema.expression.values import is_number, same, to_decimal

_ORDERED = {"lt": operator.lt, "lte": operator.le, "gt": operator.gt, "gte": operator.ge}
_OPS = {"eq", "in", *_ORDERED}


def evaluate_is(argument: Any, context: Context) -> bool:
    argument = object_argument(argument, context, "left", "operator", "right")
    op = argument["operator"]
    if op not in _OPS:
        raise context.error(f"unknown operator: {op!r}")
    left = context.evaluate(argument["left"], "left")
    right = context.evaluate(argument["right"], "right")
    if left is MISSING or right is MISSING:
        return False

    match op:
        case "eq":
            return same(left, right)
        case "in":
            return isinstance(right, list) and any(same(left, entry) for entry in right)

    # Order numbers with numbers and strings with strings, such as ISO dates.
    left_number, right_number = to_decimal(left), to_decimal(right)
    if (
        is_number(left)
        and is_number(right)
        and left_number is not None
        and right_number is not None
    ):
        return _ORDERED[op](left_number, right_number)
    if isinstance(left, str) and isinstance(right, str):
        return _ORDERED[op](left, right)
    return False
