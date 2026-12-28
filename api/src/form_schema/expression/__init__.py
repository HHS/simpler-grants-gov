"""The ``$``-JSON expression engine: one vocabulary for XML mappings, the common model,
pre-population rules, and conditions.

``evaluate`` returns an expression's value, or ``MISSING``. ``transforms`` names the
functions ``$transform`` can call, each ``transform(value, params)``. ``to_json`` returns a
value as plain JSON, with computed numbers as ``int`` or ``float``.
"""

from src.form_schema.expression.errors import ExpressionError
from src.form_schema.expression.evaluate import Transform, Transforms, evaluate, holds
from src.form_schema.expression.missing import MISSING
from src.form_schema.expression.values import to_json

__all__ = [
    "MISSING",
    "ExpressionError",
    "Transform",
    "Transforms",
    "evaluate",
    "holds",
    "to_json",
]
