"""The value transforms in ``TRANSFORMATION_REGISTRY``, as the expression engine's
``$transform`` calls them: ``transform(value, params)``."""

from typing import Any

from src.form_schema.expression import Transform, Transforms

from .value_transformers import (
    TRANSFORMATION_REGISTRY,
    ValueTransformationError,
    apply_value_transformation,
)


class _Registry(dict[str, Transform]):
    """Transforms by name. An unknown name raises ``ValueTransformationError``, as
    ``apply_value_transformation`` does."""

    def __missing__(self, name: str) -> Transform:
        raise ValueTransformationError(f"Unknown transformation type: {name}")


def registered_transforms(**extra: Transform) -> Transforms:
    """Return each transform in ``TRANSFORMATION_REGISTRY`` by name, and ``extra``, such as
    the XML mapping's ``attachment``."""
    transforms = _Registry({name: _registered(name) for name in TRANSFORMATION_REGISTRY})
    transforms.update(extra)
    return transforms


def _registered(name: str) -> Transform:
    """Return the registered transform ``name``, with ``params`` passed as keyword arguments.
    A parameter the transform doesn't take raises ``ValueTransformationError``."""

    def transform(value: Any, params: dict[str, Any]) -> Any:
        try:
            return apply_value_transformation(value, {"type": name, "params": params})
        except TypeError as err:
            raise ValueTransformationError(f"{name}: {err}") from err

    return transform
