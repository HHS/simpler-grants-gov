"""MISSING: the result of an expression with no value, such as a ``$get`` for an absent field."""

from enum import Enum


class Missing(Enum):
    """No value. Distinct from ``None``: an answer of ``null`` is present."""

    MISSING = "missing"

    def __repr__(self) -> str:
        return "MISSING"


MISSING = Missing.MISSING


class _MissingEntry(Enum):
    """A list entry with no value, which list words tell apart from ``None``. ``serialize``
    writes it as ``null``, so it never leaves the engine."""

    ENTRY = "missing entry"

    def __repr__(self) -> str:
        return "MISSING_ENTRY"


MISSING_ENTRY = _MissingEntry.ENTRY
