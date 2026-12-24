"""``$exists``: whether a value isn't MISSING. ``null``, ``""``, and ``[]`` exist."""

from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.missing import MISSING


def evaluate_exists(argument: Any, context: Context) -> bool:
    return context.value_of(argument) is not MISSING
