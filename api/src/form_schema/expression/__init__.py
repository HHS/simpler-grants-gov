"""The ``$``-JSON expression engine: one vocabulary for XML mappings, the common model,
pre-population rules, and conditions.

``evaluate`` is the entry point. A context that needs its own words, such as the XML mapping,
passes a ``Vocabulary`` built on ``WORDS``. ``transforms`` names the functions ``$transform``
calls.
"""

from src.form_schema.expression.context import Context, Handler, Transform, Transforms, Vocabulary
from src.form_schema.expression.errors import ExpressionError
from src.form_schema.expression.evaluate import evaluate, holds
from src.form_schema.expression.handlers import WORDS
from src.form_schema.expression.missing import MISSING
from src.form_schema.expression.values import to_decimal, to_json

__all__ = [
    "MISSING",
    "WORDS",
    "Context",
    "ExpressionError",
    "Handler",
    "Transform",
    "Transforms",
    "Vocabulary",
    "evaluate",
    "holds",
    "to_decimal",
    "to_json",
]
