"""``$sum``, ``$subtract``, ``$multiply``, and ``$divide``: arithmetic.

``$sum`` and ``$multiply`` take a list of values, ``$subtract`` takes ``{value, minus}``, and
``$divide`` takes ``{value, by}``. Each reads a number or a decimal string, such as
``"1234.50"``, as a ``Decimal``. A MISSING input gives MISSING and ``null`` gives ``null``,
except that ``$sum`` skips both and ``$subtract`` skips MISSING entries of ``minus``. Any other
input, such as ``""``, ``"hello"``, ``true``, or a list, is an error, and so is division by 0.
``$sum`` and ``$multiply`` read their list as the list words do: MISSING or ``null`` is no
list, which sums to 0 and multiplies to MISSING.
"""

from decimal import Decimal
from math import prod
from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.handlers.arguments import list_argument, list_value, object_argument
from src.form_schema.expression.missing import MISSING
from src.form_schema.expression.values import to_decimal


def evaluate_sum(argument: Any, context: Context) -> Decimal:
    values = list_value(context.value_of(argument), context) or []
    present = [value for value in values if value is not MISSING and value is not None]
    return sum((_amount(value, context) for value in present), Decimal(0))


def evaluate_subtract(argument: Any, context: Context) -> Any:
    argument = object_argument(argument, context, "value", "minus")
    value = context.evaluate(argument["value"], "value")
    minus = [
        context.evaluate(amount, f"minus[{i}]")
        for i, amount in enumerate(list_argument(argument["minus"], context))
    ]
    minus = [amount for amount in minus if amount is not MISSING]
    if value is MISSING:
        return MISSING
    if value is None or None in minus:
        return None
    return _amount(value, context) - sum((_amount(a, context) for a in minus), Decimal(0))


def evaluate_multiply(argument: Any, context: Context) -> Any:
    # Read a literal list's entries one by one, so a MISSING entry stays MISSING, not None.
    if isinstance(argument, list):
        values: list[Any] | None = [
            context.evaluate(value, f"[{i}]") for i, value in enumerate(argument)
        ]
    else:
        values = list_value(context.value_of(argument), context)
    if values is None or MISSING in values:
        return MISSING
    if None in values:
        return None
    return prod((_amount(value, context) for value in values), start=Decimal(1))


def evaluate_divide(argument: Any, context: Context) -> Any:
    argument = object_argument(argument, context, "value", "by")
    value = context.evaluate(argument["value"], "value")
    by = context.evaluate(argument["by"], "by")
    if value is MISSING or by is MISSING:
        return MISSING
    if value is None or by is None:
        return None
    divisor = _amount(by, context)
    if not divisor:
        raise context.error("division by 0")
    return _amount(value, context) / divisor


def _amount(value: Any, context: Context) -> Decimal:
    """Return an input as a ``Decimal``.

    Raises:
        ExpressionError: for a value that isn't a number or a decimal string.
    """
    amount = to_decimal(value)
    if amount is None:
        raise context.error(f"expected a number, not {value!r}")
    return amount
