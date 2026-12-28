"""``$literal``: its argument, unevaluated."""

from typing import Any

from src.form_schema.expression.context import Context


def evaluate_literal(argument: Any, _context: Context) -> Any:
    return argument
