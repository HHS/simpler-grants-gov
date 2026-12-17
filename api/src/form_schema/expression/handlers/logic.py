"""``$and``, ``$or``, and ``$not``: conditions combined. A condition holds only when it's
``true``."""

from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.handlers.arguments import list_argument


def evaluate_and(argument: Any, context: Context) -> bool:
    conditions = list_argument(argument, context)
    return all(context.evaluate(c, f"[{i}]") is True for i, c in enumerate(conditions))


def evaluate_or(argument: Any, context: Context) -> bool:
    conditions = list_argument(argument, context)
    return any(context.evaluate(c, f"[{i}]") is True for i, c in enumerate(conditions))


def evaluate_not(argument: Any, context: Context) -> bool:
    return context.value_of(argument) is not True
