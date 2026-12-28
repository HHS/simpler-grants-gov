"""Run the simpler-forms expression cases against the expression engine.

The JSON files in ``cases/`` are copied from simpler-forms' ``cases/expressions`` folder. Read
them from the installed simpler-forms package once the forms workspace installs a release that
includes them.
"""

import json
from decimal import Decimal
from pathlib import Path
from typing import Any

import pytest

from src.form_schema.expression import MISSING, ExpressionError, evaluate, to_json

CASES_DIR = Path(__file__).parent / "cases"


def _load_cases() -> list[Any]:
    params = []
    for path in sorted(CASES_DIR.glob("*.json")):
        if path.name == "case.schema.json":
            continue
        for case in json.loads(path.read_text())["cases"]:
            params.append(pytest.param(case, id=f"{path.stem}: {case['name']}"))
    return params


def _comparable(value: Any) -> Any:
    """Return a value with numbers as decimals and booleans tagged, so 1 equals 1.0 and true
    doesn't equal 1."""
    if isinstance(value, bool):
        return ("bool", value)
    if isinstance(value, (int, float, Decimal)):
        return Decimal(str(value))
    if isinstance(value, list):
        return [_comparable(entry) for entry in value]
    if isinstance(value, dict):
        return {key: _comparable(entry) for key, entry in value.items()}
    return value


@pytest.mark.parametrize("case", _load_cases())
def test_engine_matches_shared_case(case: dict[str, Any]) -> None:
    if case.get("error"):
        with pytest.raises(ExpressionError):
            evaluate(case["expression"], case["input"])
        return

    result = evaluate(case["expression"], case["input"])
    if "output" not in case:
        assert result is MISSING
    else:
        assert result is not MISSING
        assert _comparable(to_json(result)) == _comparable(case["output"])
