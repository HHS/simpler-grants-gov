"""Tests for the AFRI Project Type generated from forms/specs.

There is no hand-written form to compare it with, so these check its JSON Schema directly.
"""

import copy

import pytest

from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from tests.src.form_schema.forms.conftest import (
    validate_max_length,
    validate_min_length,
    validate_required,
)
from tests.src.form_schema.forms.ui_rule_conditions import condition_is_met, ui_rule

# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

_FULL_FORM = {
    "project_type": "Research",
    "grant": {
        "type": "Food and Agriculture Science Enhancement (FASE)",
        "fase_type": "Strengthening",
        "strengthening_type": "Strengthening Seed",
    },
}

# Only the answers the form requires.
_MINIMAL_FORM = {"project_type": "Integrated", "grant": {"type": "Standard"}}

_OTHER_GRANT = {
    "project_type": "Extension",
    "grant": {"type": "Other", "other_description": "Food Safety Outreach"},
}


def _issues(data: dict, form) -> list[tuple[str, str]]:
    return [(issue.type, issue.field) for issue in validate_json_schema_for_form(data, form)]


# ---------------------------------------------------------------------------
# Valid form tests
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    "data", [_FULL_FORM, _MINIMAL_FORM, _OTHER_GRANT], ids=["fase", "minimal", "other"]
)
def test_answered_form_is_valid(data, afri_project_type_generated_v2_0):
    validate_required(copy.deepcopy(data), [], afri_project_type_generated_v2_0)


# ---------------------------------------------------------------------------
# Required field tests
# ---------------------------------------------------------------------------


def test_empty_form_requires_project_and_grant_type(afri_project_type_generated_v2_0):
    validate_required({}, ["$.project_type", "$.grant"], afri_project_type_generated_v2_0)


def test_grant_requires_type(afri_project_type_generated_v2_0):
    data = {"project_type": "Research", "grant": {}}
    validate_required(data, ["$.grant.type"], afri_project_type_generated_v2_0)


def test_other_grant_requires_description(afri_project_type_generated_v2_0):
    data = copy.deepcopy(_OTHER_GRANT)
    del data["grant"]["other_description"]
    validate_required(data, ["$.grant.other_description"], afri_project_type_generated_v2_0)


# The FASE and strengthening types show only for their grant type, but the XSD makes them
# optional, so the form doesn't require them either.
def test_fase_grant_does_not_require_fase_type(afri_project_type_generated_v2_0):
    data = {"project_type": "Research", "grant": {"type": _FULL_FORM["grant"]["type"]}}
    validate_required(data, [], afri_project_type_generated_v2_0)


# ---------------------------------------------------------------------------
# Field value tests
# ---------------------------------------------------------------------------


def test_other_description_rejects_answer_past_max_length(afri_project_type_generated_v2_0):
    data = copy.deepcopy(_OTHER_GRANT)
    data["grant"]["other_description"] = "a" * 61
    validate_max_length(data, ["$.grant.other_description"], afri_project_type_generated_v2_0)


def test_other_description_rejects_empty_answer(afri_project_type_generated_v2_0):
    data = copy.deepcopy(_OTHER_GRANT)
    data["grant"]["other_description"] = ""
    validate_min_length(data, ["$.grant.other_description"], afri_project_type_generated_v2_0)


@pytest.mark.parametrize(
    ("path", "value"),
    [
        (("project_type",), "Teaching"),
        (("grant", "type"), "FASE"),
        (("grant", "fase_type"), "Fellowship"),
        (("grant", "strengthening_type"), "Seed"),
    ],
    ids=["project_type", "grant_type", "fase_type", "strengthening_type"],
)
def test_choice_rejects_answer_outside_its_list(path, value, afri_project_type_generated_v2_0):
    data = copy.deepcopy(_FULL_FORM)
    target = data
    for key in path[:-1]:
        target = target[key]
    target[path[-1]] = value
    assert _issues(data, afri_project_type_generated_v2_0) == [("enum", "$." + ".".join(path))]


@pytest.mark.parametrize(
    "grant_type,shown",
    [("Food and Agriculture Science Enhancement (FASE)", True), ("Standard", False)],
    ids=["FASE grant", "other grant type"],
)
def test_strengthening_type_shown_only_for_fase_strengthening_grant(
    grant_type, shown, afri_project_type_generated_v2_0
):
    rule = ui_rule(
        afri_project_type_generated_v2_0, scope="#/properties/grant/properties/strengthening_type"
    )
    answers = {"grant": {"type": grant_type, "fase_type": "Strengthening"}}
    assert rule["effect"] == "SHOW"
    assert condition_is_met(rule["condition"], answers) is shown
