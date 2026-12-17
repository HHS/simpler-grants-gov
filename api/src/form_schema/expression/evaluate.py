"""Evaluate a ``$``-JSON expression against a form's answers.

An expression is a literal, a list of expressions, a word (an object with one ``$`` key,
such as ``{"$get": "country"}``), or an object without a ``$`` key, whose values are
evaluated in turn. Each word's handler is in ``handlers/``.

- An absent field gives MISSING. ``null``, ``""``, and ``[]`` are present.
- Math uses ``Decimal``, never ``float``. A MISSING input gives MISSING and ``null`` gives
  ``None``, and any other value that isn't a number, ``""`` included, is an error.
- A comparison with a missing side is false.
"""

from typing import Any

from src.form_schema.expression.context import Context, Transform, Transforms
from src.form_schema.expression.handlers import WORDS
from src.form_schema.expression.values import serialize

__all__ = ["Transform", "Transforms", "evaluate", "holds"]


def evaluate(
    expression: Any,
    data: Any,
    *,
    scope: Any = None,
    transforms: Transforms | None = None,
) -> Any:
    """Return the value of ``expression`` read against ``data``, or MISSING.

    ``scope`` is where paths start, such as the array item a rule's field is in, and
    defaults to ``data``; ``$$INPUT`` paths read ``data``. ``transforms`` are the functions
    ``$transform`` calls, by name. A number computed by a math word is a ``Decimal``.

    Raises:
        ExpressionError: for an expression that isn't valid, a ``$match`` value with no case
            and no default, or a ``$transform`` name that isn't in ``transforms``.
    """
    context = Context(
        scope=data if scope is None else scope,
        root=data,
        location="$",
        words=WORDS,
        transforms={} if transforms is None else transforms,
    )
    return serialize(context.value_of(expression))


def holds(
    expression: Any, data: Any, *, scope: Any = None, transforms: Transforms | None = None
) -> bool:
    """Return whether a condition is ``true``. Any other value, including MISSING, is false."""
    return evaluate(expression, data, scope=scope, transforms=transforms) is True
