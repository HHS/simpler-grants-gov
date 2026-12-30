"""Tests for the CD511 Form generated from forms/specs.

The hand-written form (test_cd511.py) stores the same answers under other paths, so these
check the generated form's JSON Schema on its own.
"""

import copy

import pytest

from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from tests.src.form_schema.forms.conftest import validate_max_length, validate_required

# Every question answered, plus the signature and date Grants.gov fills in on submission.
_FULL_FORM = {
    "organization_name": "Coastal Fisheries Institute",
    "award_number": "NA26NOS4200123",
    "project_name": "Estuary Habitat Restoration",
    "signer": {
        "name": {
            "prefix": "Ms.",
            "first_name": "Avery",
            "middle_name": "Rae",
            "last_name": "Pine",
            "suffix": "III",
        },
        "title": "Executive Director",
        "signature": "Avery Pine",
        "date_signed": "2026-11-02",
    },
}

# Only the answers the form requires, with a project name and no award number.
_MINIMAL_FORM = {
    "organization_name": "Coastal Fisheries Institute",
    "project_name": "Estuary Habitat Restoration",
    "signer": {
        "name": {"first_name": "Jonah", "last_name": "Reed"},
        "title": "Certifying Official",
    },
}


def _full_form() -> dict:
    return copy.deepcopy(_FULL_FORM)


def _issues(data: dict, form) -> list[tuple[str, str]]:
    return [(issue.type, issue.field) for issue in validate_json_schema_for_form(data, form)]


def test_full_form_is_valid(cd511_generated_v1_1):
    validate_required(_full_form(), [], cd511_generated_v1_1)


def test_form_without_optional_answers_is_valid(cd511_generated_v1_1):
    validate_required(copy.deepcopy(_MINIMAL_FORM), [], cd511_generated_v1_1)


def test_empty_form_requires_organization_signer_award_and_project(cd511_generated_v1_1):
    expected = ["$.organization_name", "$.signer", "$.award_number", "$.project_name"]
    validate_required({}, expected, cd511_generated_v1_1)


@pytest.mark.parametrize("answered", ["award_number", "project_name"])
def test_award_number_or_project_name_satisfies_rule(answered, cd511_generated_v1_1):
    data = _full_form()
    del data["project_name" if answered == "award_number" else "award_number"]
    validate_required(data, [], cd511_generated_v1_1)


def test_missing_award_number_and_project_name_requires_each(cd511_generated_v1_1):
    data = _full_form()
    del data["award_number"]
    del data["project_name"]
    validate_required(data, ["$.award_number", "$.project_name"], cd511_generated_v1_1)


def test_signer_requires_name_and_title(cd511_generated_v1_1):
    data = _full_form()
    data["signer"] = {}
    validate_required(data, ["$.signer.name", "$.signer.title"], cd511_generated_v1_1)


def test_signer_name_requires_first_and_last(cd511_generated_v1_1):
    data = _full_form()
    data["signer"]["name"] = {}
    expected = ["$.signer.name.first_name", "$.signer.name.last_name"]
    validate_required(data, expected, cd511_generated_v1_1)


@pytest.mark.parametrize(
    ("path", "length"),
    [
        ("organization_name", 61),
        ("award_number", 26),
        ("project_name", 61),
        ("signer.title", 46),
        ("signer.name.prefix", 11),
        ("signer.name.first_name", 36),
        ("signer.name.middle_name", 26),
        ("signer.name.last_name", 61),
        ("signer.name.suffix", 11),
        ("signer.signature", 145),
    ],
)
def test_field_rejects_answer_past_max_length(path, length, cd511_generated_v1_1):
    data = _full_form()
    *parents, field = path.split(".")
    target = data
    for parent in parents:
        target = target[parent]
    target[field] = "a" * length
    validate_max_length(data, [f"$.{path}"], cd511_generated_v1_1)


def test_date_signed_rejects_non_date(cd511_generated_v1_1):
    data = _full_form()
    data["signer"]["date_signed"] = "11/02/2026"
    assert _issues(data, cd511_generated_v1_1) == [("format", "$.signer.date_signed")]
