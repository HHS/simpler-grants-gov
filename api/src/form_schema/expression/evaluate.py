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

from src.form_schema.expression.context import Context, Transforms, Vocabulary
from src.form_schema.expression.handlers import WORDS
from src.form_schema.expression.missing import MISSING
from src.form_schema.expression.values import serialize

_SCOPE_IS_DATA: Any = object()

# =============================================================================
# PUBLIC FUNCTIONS
# =============================================================================


def evaluate(
    expression: Any,
    data: Any,
    *,
    scope: Any = _SCOPE_IS_DATA,
    vocabulary: Vocabulary | None = None,
    transforms: Transforms | None = None,
) -> Any:
    """Return the value of ``expression`` read against ``data``, or MISSING.

    ``scope`` is where paths start, such as the array item a rule's field is in; ``$$INPUT``
    paths read ``data``. ``vocabulary`` defaults to ``EXPRESSIONS``. ``transforms`` are the
    functions ``$transform`` calls, by name.

    Raises:
        ExpressionError: for an expression that isn't valid, a ``$match`` value with no case
            and no default, or a ``$transform`` name that isn't in ``transforms``.
    """
    context = Context(
        scope=data if scope is _SCOPE_IS_DATA else scope,
        root=data,
        location="$",
        vocabulary=vocabulary or EXPRESSIONS,
        transforms={} if transforms is None else transforms,
    )
    return serialize(context.value_of(expression))


def holds(
    expression: Any,
    data: Any,
    *,
    scope: Any = _SCOPE_IS_DATA,
    transforms: Transforms | None = None,
) -> bool:
    """Return whether a condition is ``true``. Any other value, including MISSING, is false."""
    return evaluate(expression, data, scope=scope, transforms=transforms) is True


# =============================================================================
# DEFAULT VOCABULARY
# =============================================================================


def build_structure(node: dict[str, Any], context: Context) -> Any:
    """Evaluate each value of an object and leave out MISSING ones. Return MISSING when every
    value is MISSING."""
    written = {key: context.evaluate(child, key) for key, child in node.items()}
    written = {key: value for key, value in written.items() if value is not MISSING}
    return written or MISSING


EXPRESSIONS = Vocabulary(words=WORDS, build_object=build_structure)
"""Every shared word, with an object as a structure of values."""
