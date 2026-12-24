"""Check the shape of a word's argument before its handler reads it."""

from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.missing import MISSING


def object_argument(argument: Any, context: Context, *required: str) -> dict[str, Any]:
    """Return ``argument`` as an object with every key in ``required``.

    Raises:
        ExpressionError: for an argument that isn't an object, or lacks a required key.
    """
    if not isinstance(argument, dict):
        raise context.error(f"expected an object, not {type(argument).__name__}")
    absent = [key for key in required if key not in argument]
    if absent:
        raise context.error(f"requires {', '.join(absent)}")
    return argument


def list_value(value: Any, context: Context) -> list[Any] | None:
    """Return a list word's evaluated input as a list, or None for no list: MISSING or
    ``null``.

    Raises:
        ExpressionError: for any other value that isn't a list, ``""`` included.
    """
    if isinstance(value, list):
        return value
    if value is MISSING or value is None:
        return None
    raise context.error(f"expected a list, not {type(value).__name__}")


def list_argument(argument: Any, context: Context) -> list[Any]:
    """Return ``argument`` as a list.

    Raises:
        ExpressionError: for an argument that isn't a list.
    """
    if not isinstance(argument, list):
        raise context.error(f"expected a list, not {type(argument).__name__}")
    return argument
