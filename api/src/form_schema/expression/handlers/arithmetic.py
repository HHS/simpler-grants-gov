"""``$sum``, ``$subtract``, ``$multiply``, and ``$divide``: arithmetic.

``$sum`` and ``$multiply`` take a list of values, ``$subtract`` takes ``{value, minus}``, and
``$divide`` takes ``{value, by}``. Each reads a number or a decimal string, such as
``"1234.50"``, as a ``Decimal``. Every word counts any other input, such as MISSING, ``null``,
``""``, ``[]``, or ``"hello"``, as 0, and never raises an error for one. An empty or MISSING
list sums to 0. An empty list multiplies to 1, and a MISSING one to 0. Only ``$divide`` by 0
gives MISSING. ``$sum`` and ``$multiply`` read their list as the list words do: MISSING or
``null`` is no list, and any other value that isn't a list, ``""`` included, is an error.
"""

from decimal import Decimal
from math import prod
from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.handlers.arguments import list_argument, list_value, object_argument
from src.form_schema.expression.missing import MISSING
from src.form_schema.expression.values import to_decimal


def evaluate_sum(argument: Any, context: Context) -> Decimal:
    return sum((_amount(value) for value in _values(argument, context)), Decimal(0))


def evaluate_subtract(argument: Any, context: Context) -> Decimal:
    argument = object_argument(argument, context, "value", "minus")
    value = _amount(context.evaluate(argument["value"], "value"))
    minus = context.evaluate(list_argument(argument["minus"], context), "minus")
    return value - sum((_amount(amount) for amount in minus), Decimal(0))


def evaluate_multiply(argument: Any, context: Context) -> Any:
    values = list_value(context.value_of(argument), context)
    if values is None:
        return Decimal(0)
    return prod((_amount(value) for value in values), start=Decimal(1))


def evaluate_divide(argument: Any, context: Context) -> Any:
    argument = object_argument(argument, context, "value", "by")
    dividend = _amount(context.evaluate(argument["value"], "value"))
    divisor = to_decimal(context.evaluate(argument["by"], "by"))
    return dividend / divisor if divisor else MISSING


def _values(argument: Any, context: Context) -> list[Any]:
    """Return a math word's inputs, in order. No list has none."""
    return list_value(context.value_of(argument), context) or []


def _amount(value: Any) -> Decimal:
    """Return an input as a ``Decimal``, or 0 when it isn't a number."""
    amount = to_decimal(value)
    return Decimal(0) if amount is None else amount
