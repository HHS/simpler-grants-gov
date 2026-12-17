"""JSON values as the words read them: decimals, equality, blanks, and the JSON they write."""

import re
from decimal import Decimal
from typing import Any

from src.form_schema.expression.missing import MISSING, MISSING_ENTRY

# A decimal string the math words read as a number: "12", "-3.50"
_DECIMAL_STRING = re.compile(r"-?\d+(\.\d+)?")


def to_decimal(value: Any) -> Decimal | None:
    """Return a number or decimal string as a ``Decimal``, or None for anything else."""
    if isinstance(value, bool):
        return None
    if isinstance(value, Decimal):
        return value
    if isinstance(value, int):
        return Decimal(value)
    if isinstance(value, float):
        return Decimal(str(value))
    if isinstance(value, str) and _DECIMAL_STRING.fullmatch(value.strip()):
        return Decimal(value.strip())
    return None


def serialize(value: Any) -> Any:
    """Return ``value`` with each MISSING_ENTRY in its lists as ``None``, inside objects too.
    An object keeps its type, such as the XML mapping's ``Group``."""
    if value is MISSING_ENTRY:
        return None
    if isinstance(value, list):
        return [serialize(entry) for entry in value]
    if isinstance(value, dict):
        return type(value)({key: serialize(entry) for key, entry in value.items()})
    return value


def to_json(value: Any) -> Any:
    """Return ``value`` as JSON: MISSING entries dropped, MISSING_ENTRY as ``None``, and a
    ``Decimal`` as an int or float."""
    if value is MISSING_ENTRY:
        return None
    if isinstance(value, Decimal):
        return int(value) if value == value.to_integral_value() else float(value)
    if isinstance(value, list):
        return [to_json(entry) for entry in value if entry is not MISSING]
    if isinstance(value, dict):
        return {key: to_json(entry) for key, entry in value.items() if entry is not MISSING}
    return value


def same(value: Any, other: Any) -> bool:
    """Return whether two values are equal as JSON, comparing lists and objects entry by entry.
    A boolean never equals a number, ``1`` equals ``1.0``, and MISSING_ENTRY equals ``None``."""
    value, other = (None if v is MISSING_ENTRY else v for v in (value, other))
    if isinstance(value, bool) or isinstance(other, bool):
        return isinstance(value, bool) and isinstance(other, bool) and value == other
    if is_number(value) and is_number(other):
        return to_decimal(value) == to_decimal(other)
    if isinstance(value, list) and isinstance(other, list):
        return len(value) == len(other) and all(map(same, value, other, strict=True))
    if isinstance(value, dict) and isinstance(other, dict):
        return value.keys() == other.keys() and all(same(value[k], other[k]) for k in value)
    return type(value) is type(other) and value == other


def is_number(value: Any) -> bool:
    """Return whether ``value`` is a JSON number. A boolean isn't one."""
    return isinstance(value, (int, float, Decimal)) and not isinstance(value, bool)


def is_blank(value: Any) -> bool:
    """Return whether ``value`` is MISSING, ``null``, ``""``, or ``[]``: nothing to match or
    transform."""
    return value is MISSING or value is None or value == "" or value == []
