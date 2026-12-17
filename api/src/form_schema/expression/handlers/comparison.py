"""``$is {left, operator, right, as?}``: whether ``left operator right`` holds. False when
either side is MISSING. ``operator`` is ``eq``, ``lt``, ``lte``, ``gt``, ``gte``, or ``in``;
for "not equal", wrap ``eq`` in ``$not``, and for "contains", put the list on the right of
``in``.

Without ``as``, values of different JSON types are never equal or in order: ``"5"`` isn't
``5``. With ``as`` (``string``, ``numeric``, ``decimal``, ``date``, or ``datetime``), both
sides are read as that type first (``read_as.py``), and with ``in``, ``left`` and each item of
``right`` are. False when a side is ``null`` or MISSING, and a ``null`` or MISSING item of
``right`` matches nothing. Any other value that can't be read as ``as`` is an error.
"""

import operator
from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.handlers.arguments import object_argument
from src.form_schema.expression.missing import MISSING, MISSING_ENTRY
from src.form_schema.expression.read_as import TYPES, read_as
from src.form_schema.expression.values import is_number, same, to_decimal

_ORDERED = {"lt": operator.lt, "lte": operator.le, "gt": operator.gt, "gte": operator.ge}
_OPS = {"eq", "in", *_ORDERED}


def evaluate_is(argument: Any, context: Context) -> bool:
    argument = object_argument(argument, context, "left", "operator", "right")
    op, as_type = argument["operator"], argument.get("as")
    if op not in _OPS:
        raise context.error(f"unknown operator: {op!r}")
    if as_type is not None and as_type not in TYPES:
        raise context.error(f"unknown as: {as_type!r}")
    left = context.evaluate(argument["left"], "left")
    right = context.evaluate(argument["right"], "right")
    if left is MISSING or right is MISSING:
        return False
    if as_type is not None:
        return _compare_as(left, op, right, as_type, context)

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


def _compare_as(left: Any, op: str, right: Any, as_type: str, context: Context) -> bool:
    """Return whether ``left op right`` holds with both sides read as ``as_type``. False for a
    ``null`` side."""
    if left is None:
        return False
    value = _read(left, as_type, context)
    if op == "in":
        return isinstance(right, list) and any(
            entry is not MISSING_ENTRY
            and entry is not None
            and _read(entry, as_type, context) == value
            for entry in right
        )
    if right is None:
        return False
    other = _read(right, as_type, context)
    return value == other if op == "eq" else _ORDERED[op](value, other)


def _read(value: Any, as_type: str, context: Context) -> Any:
    """Return ``value`` read as ``as_type``.

    Raises:
        ExpressionError: for a value that can't be read as ``as_type``.
    """
    result = read_as(value, as_type)
    if result is None:
        raise context.error(f"not {as_type}: {value!r}")
    return result
