"""``$field``: the value at a path, or MISSING. ``$$ROOT.`` reads the data from inside an
item."""

from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.paths import read


def evaluate_field(argument: Any, context: Context) -> Any:
    if not isinstance(argument, str):
        raise context.error("expected a path")
    try:
        return read(context.scope, argument, context.root)
    except ValueError as err:
        raise context.error(str(err)) from err
