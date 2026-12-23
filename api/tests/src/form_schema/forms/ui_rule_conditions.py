"""Helpers that find a UI schema rule and check its condition against answers, as JSON Forms does."""

from typing import Any

import jsonschema

from src.db.models.competition_models import Form


def ui_rule(form: Form, *, scope: str | None = None, label: str | None = None) -> dict:
    """Return the rule on the UI schema element with this `scope` or, for a Group, this `label`."""
    matches: list[dict] = []

    def walk(node: Any) -> None:
        if isinstance(node, dict):
            if "rule" in node and (
                (scope is not None and node.get("scope") == scope)
                or (label is not None and node.get("label") == label)
            ):
                matches.append(node["rule"])
            for value in node.values():
                walk(value)
        elif isinstance(node, list):
            for value in node:
                walk(value)

    walk(form.form_ui_schema)
    assert len(matches) == 1, f"expected one rule for {scope or label}, found {len(matches)}"
    return matches[0]


def condition_is_met(condition: dict, answers: dict) -> bool:
    """Return whether answers meet a rule condition: a scope and schema, or an AND/OR of them."""
    if "conditions" in condition:
        results = [condition_is_met(inner, answers) for inner in condition["conditions"]]
        return all(results) if condition["type"] == "AND" else any(results)
    value: Any = answers
    for key in condition["scope"].removeprefix("#/").split("/")[1::2]:
        value = value.get(key) if isinstance(value, dict) else None
    return jsonschema.Draft202012Validator(condition["schema"]).is_valid(value)
