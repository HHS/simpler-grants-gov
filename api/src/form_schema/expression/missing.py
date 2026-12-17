"""MISSING: the result of an expression with no value, such as a ``$field`` for an absent field."""

from enum import Enum


class Missing(Enum):
    """No value. Distinct from ``None``: an answer of ``null`` is present."""

    MISSING = "missing"

    def __repr__(self) -> str:
        return "MISSING"


MISSING = Missing.MISSING
