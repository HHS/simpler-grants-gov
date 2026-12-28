"""``$get``: the value at a path, or MISSING. ``$$INPUT.`` reads the data from inside an
item, and ``$$INDEX`` is the item's position."""

from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.paths import read


def evaluate_get(argument: Any, context: Context) -> Any:
    if not isinstance(argument, str):
        raise context.error("expected a path")
    try:
        return read(context.scope, argument, context.root, context.index)
    except ValueError as err:
        raise context.error(str(err)) from err
