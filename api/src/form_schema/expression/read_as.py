"""Read a value as ``$is``'s ``as`` type: ``string``, ``numeric``, ``decimal``, ``date``, or
``datetime``."""

import math
import re
from datetime import date
from decimal import Decimal
from typing import Any

from src.form_schema.expression.values import is_number

TYPES = ("string", "numeric", "decimal", "date", "datetime")

# A decimal string: "12", "-3.50", ".5". No exponent and no spaces.
_DECIMAL = re.compile(r"-?(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)")

# A YYYY-MM-DD date
_DATE = re.compile(r"([0-9]{4})-([0-9]{2})-([0-9]{2})")

# An RFC 3339 date and time, with seconds and an offset: "2026-12-17T09:30:00-05:00"
_DATETIME = re.compile(
    r"([0-9]{4}-[0-9]{2}-[0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})(?:\.([0-9]{1,9}))?"
    r"(Z|([+-])([0-9]{2}):([0-9]{2}))",
    re.IGNORECASE,
)

_EPOCH = date(1970, 1, 1).toordinal()


def read_as(value: Any, as_type: str) -> Any:
    """Return ``value`` read as ``as_type``, or None for a value that can't be read as it:
    ``"abc"`` or ``"1e3"`` as ``decimal``, ``"2026-02-30"`` as ``date``, or ``None`` as any
    type.

    Two values read as the same type compare with ``<`` and ``==``: a ``str`` for ``string``
    and ``date``, a ``float`` for ``numeric``, a ``Decimal`` for ``decimal``, and nanoseconds
    since 1970 for ``datetime``.
    """
    match as_type:
        case "string":
            return value if isinstance(value, str) else None
        case "numeric":
            amount = _decimal(value)
            return None if amount is None else float(amount)
        case "decimal":
            return _decimal(value)
        case "date":
            return value if isinstance(value, str) and _epoch_days(value) is not None else None
        case "datetime":
            return _instant(value) if isinstance(value, str) else None
    return None


def _decimal(value: Any) -> Decimal | None:
    """Return a JSON number or decimal string as a ``Decimal``, or None for anything else."""
    if is_number(value):
        if isinstance(value, float):
            # Read the shortest decimal form of the number: 0.1, not 0.1000000000000000055...
            return Decimal(repr(value)) if math.isfinite(value) else None
        return Decimal(value)
    if isinstance(value, str) and _DECIMAL.fullmatch(value):
        return Decimal(value)
    return None


def _epoch_days(text: str) -> int | None:
    """Return the days from 1970-01-01 to a ``YYYY-MM-DD`` date, or None for one that doesn't
    exist, such as ``2026-02-30``."""
    match = _DATE.fullmatch(text)
    if match is None:
        return None
    try:
        day = date(*(int(part) for part in match.groups()))
    except ValueError:
        return None
    return day.toordinal() - _EPOCH


def _instant(text: str) -> int | None:
    """Return an RFC 3339 date and time as nanoseconds since 1970-01-01T00:00:00Z, or None for
    one without seconds or an offset, or with a field out of range."""
    match = _DATETIME.fullmatch(text)
    if match is None:
        return None
    days = _epoch_days(match[1])
    hour, minute, second = int(match[2]), int(match[3]), int(match[4])
    offset_hours, offset_minutes = int(match[8] or 0), int(match[9] or 0)
    if days is None or hour > 23 or minute > 59 or second > 59:
        return None
    if offset_hours > 23 or offset_minutes > 59:
        return None
    offset = 0 if match[6].upper() == "Z" else offset_hours * 60 + offset_minutes
    if match[7] == "-":
        offset = -offset
    seconds = days * 86400 + hour * 3600 + minute * 60 + second - offset * 60
    return seconds * 1_000_000_000 + int((match[5] or "").ljust(9, "0"))
