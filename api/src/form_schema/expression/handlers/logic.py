"""``$and``, ``$or``, and ``$not``: conditions combined.

A condition is ``true`` or ``false``, and one that is MISSING is ``false``, so a rule doesn't
fire on an unanswered question. Any other value, ``null`` included, is an error. ``$and`` and
``$or`` of a MISSING list are ``false``.
"""

from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.missing import MISSING, MISSING_ENTRY


def evaluate_and(argument: Any, context: Context) -> bool:
    return all(_conditions(argument, context))


def evaluate_or(argument: Any, context: Context) -> bool:
    return any(_conditions(argument, context))


def evaluate_not(argument: Any, context: Context) -> bool:
    return not truth(context.value_of(argument), context)


def truth(value: Any, context: Context) -> bool:
    """Return a condition's value as a boolean: ``False`` for MISSING.

    Raises:
        ExpressionError: for a value that isn't a boolean, ``None`` included.
    """
    if value is MISSING or value is MISSING_ENTRY:
        return False
    if isinstance(value, bool):
        return value
    raise context.error(f"expected a condition, not {value!r}")


def _conditions(argument: Any, context: Context) -> list[bool]:
    """Return the conditions of ``$and`` or ``$or`` as booleans, or ``[False]`` for a MISSING
    list, so both words give ``False``.

    Raises:
        ExpressionError: for a value that isn't a list, or an entry that isn't a condition.
    """
    values = context.value_of(argument)
    if values is MISSING:
        return [False]
    if not isinstance(values, list):
        raise context.error(f"expected a list of conditions, not {type(values).__name__}")
    return [truth(value, context) for value in values]
