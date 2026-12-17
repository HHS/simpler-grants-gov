"""``$transform {name, value, params?}``: a value changed by a function in
``value_transformers``. A blank value (MISSING, ``null``, ``""``, or ``[]``) gives MISSING.

The transform's own errors are raised as ``ValueTransformationError``.
"""

from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.handlers.arguments import object_argument
from src.form_schema.expression.missing import MISSING
from src.form_schema.expression.values import is_blank, serialize
from src.services.xml_generation.value_transformers import (
    ValueTransformationError,
    apply_value_transformation,
)


def evaluate_transform(argument: Any, context: Context) -> Any:
    argument = object_argument(argument, context, "name", "value")
    name, params = argument["name"], argument.get("params", {})
    if not isinstance(name, str) or not isinstance(params, dict):
        raise context.error("name must be a string and params an object")
    value = serialize(context.evaluate(argument["value"], "value"))
    if is_blank(value):
        return MISSING
    try:
        return serialize(apply_value_transformation(value, {"type": name, "params": params}))
    except TypeError as err:
        # Raise an unknown parameter as a transform error. Params are passed as keyword
        # arguments, so Python raises TypeError for one the transform doesn't take.
        raise ValueTransformationError(f"{context.location}: {err}") from err
