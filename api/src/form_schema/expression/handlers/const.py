"""``$const``: its argument, unevaluated."""

from typing import Any

from src.form_schema.expression.context import Context


def evaluate_const(argument: Any, _context: Context) -> Any:
    return argument
