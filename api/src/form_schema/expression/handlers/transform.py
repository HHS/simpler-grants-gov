"""``$transform {name, value, params?}``: a value changed by the function named ``name`` in
the evaluation's ``transforms``, called as ``transform(value, params)``. A blank value
(MISSING, ``null``, ``""``, or ``[]``) gives MISSING. The transform's own errors are raised
as they are, with a note naming the expression's location."""

from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.handlers.arguments import object_argument
from src.form_schema.expression.missing import MISSING
from src.form_schema.expression.values import is_blank, serialize


def evaluate_transform(argument: Any, context: Context) -> Any:
    argument = object_argument(argument, context, "name", "value")
    name, params = argument["name"], argument.get("params", {})
    if not isinstance(name, str) or not isinstance(params, dict):
        raise context.error("name must be a string and params an object")
    value = serialize(context.evaluate(argument["value"], "value"))
    if is_blank(value):
        return MISSING
    try:
        transform = context.transforms[name]
    except KeyError as err:
        raise context.error(f"unknown transform: {name}") from err
    try:
        return transform(value, params)
    except Exception as err:
        err.add_note(f"in $transform {name!r} at {context.location}")
        raise
