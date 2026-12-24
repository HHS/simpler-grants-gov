"""``$count``: the number of a list's items, blank ones included. 0 for no list."""

from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.handlers.arguments import list_value


def evaluate_count(argument: Any, context: Context) -> int:
    return len(list_value(context.value_of(argument), context) or [])
