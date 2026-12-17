"""Tests for the Grants.gov Lobbying Form generated from forms/specs.

The hand-written form (test_gg_lobbying_form.py) stores the same answers under other
paths, so these check the generated form's JSON Schema on its own.
"""

import copy

import pytest

from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from tests.src.form_schema.forms.conftest import validate_max_length, validate_required

# Every question answered, plus the signature and date Grants.gov fills in on submission.
_FULL_FORM = {
    "organization_name": "Lakeside State University",
    "signer": {
        "name": {
            "prefix": "Dr.",
            "first_name": "Renee",
            "middle_name": "Ann",
            "last_name": "Alvarez",
            "suffix": "PhD",
        },
        "title": "Director, Sponsored Programs",
        "signature": "Renee Alvarez",
        "date_signed": "2026-11-02",
    },
}

# Only the answers the form requires.
_MINIMAL_FORM = {
    "organization_name": "Prairie Grain Cooperative, Inc.",
    "signer": {
        "name": {"first_name": "Jordan", "last_name": "Park"},
        "title": "Chief Financial Officer",
    },
}


def _full_form() -> dict:
    return copy.deepcopy(_FULL_FORM)


def _issues(data: dict, form) -> list[tuple[str, str]]:
    return [(issue.type, issue.field) for issue in validate_json_schema_for_form(data, form)]


def test_full_form_is_valid(grants_gov_lobbying_generated_v1_1):
    validate_required(_full_form(), [], grants_gov_lobbying_generated_v1_1)


def test_form_without_optional_answers_is_valid(grants_gov_lobbying_generated_v1_1):
    validate_required(copy.deepcopy(_MINIMAL_FORM), [], grants_gov_lobbying_generated_v1_1)


def test_empty_form_requires_organization_and_signer(grants_gov_lobbying_generated_v1_1):
    expected = ["$.organization_name", "$.signer"]
    validate_required({}, expected, grants_gov_lobbying_generated_v1_1)


def test_signer_requires_name_and_title(grants_gov_lobbying_generated_v1_1):
    data = _full_form()
    data["signer"] = {}
    validate_required(data, ["$.signer.name", "$.signer.title"], grants_gov_lobbying_generated_v1_1)


def test_signer_name_requires_first_and_last(grants_gov_lobbying_generated_v1_1):
    data = _full_form()
    data["signer"]["name"] = {}
    expected = ["$.signer.name.first_name", "$.signer.name.last_name"]
    validate_required(data, expected, grants_gov_lobbying_generated_v1_1)


@pytest.mark.parametrize(
    ("path", "length"),
    [
        ("organization_name", 61),
        ("signer.title", 46),
        ("signer.name.first_name", 36),
        ("signer.name.last_name", 61),
    ],
)
def test_field_rejects_answer_past_max_length(path, length, grants_gov_lobbying_generated_v1_1):
    data = _full_form()
    *parents, field = path.split(".")
    target = data
    for parent in parents:
        target = target[parent]
    target[field] = "a" * length
    validate_max_length(data, [f"$.{path}"], grants_gov_lobbying_generated_v1_1)


def test_date_signed_rejects_non_date(grants_gov_lobbying_generated_v1_1):
    data = _full_form()
    data["signer"]["date_signed"] = "11/02/2026"
    assert _issues(data, grants_gov_lobbying_generated_v1_1) == [("format", "$.signer.date_signed")]
