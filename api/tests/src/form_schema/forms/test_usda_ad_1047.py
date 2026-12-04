"""Tests for the USDA AD-1047 generated from forms/specs.

There is no hand-written form to compare it with, so these check its JSON Schema directly.
"""

import copy

import pytest

from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from tests.src.form_schema.forms.conftest import validate_max_length, validate_required

# Every question answered, plus the signature and date Grants.gov fills in on submission.
_FULL_FORM = {
    "organization_name": "Lakeside State University",
    "project_name": "Soil Health Monitoring Network",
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
    "project_name": "NA26NIFA0001",
    "signer": {
        "name": {"first_name": "Jordan", "last_name": "Park"},
        "title": "Chief Financial Officer",
    },
}


def _full_form() -> dict:
    return copy.deepcopy(_FULL_FORM)


def _issues(data: dict, form) -> list[tuple[str, str]]:
    return [(issue.type, issue.field) for issue in validate_json_schema_for_form(data, form)]


def test_full_form_is_valid(usda_ad_1047_generated_v1_0):
    validate_required(_full_form(), [], usda_ad_1047_generated_v1_0)


def test_form_without_optional_answers_is_valid(usda_ad_1047_generated_v1_0):
    validate_required(copy.deepcopy(_MINIMAL_FORM), [], usda_ad_1047_generated_v1_0)


def test_empty_form_requires_organization_project_and_signer(usda_ad_1047_generated_v1_0):
    expected = ["$.organization_name", "$.project_name", "$.signer"]
    validate_required({}, expected, usda_ad_1047_generated_v1_0)


def test_signer_requires_name_and_title(usda_ad_1047_generated_v1_0):
    data = _full_form()
    data["signer"] = {}
    validate_required(data, ["$.signer.name", "$.signer.title"], usda_ad_1047_generated_v1_0)


def test_signer_name_requires_first_and_last(usda_ad_1047_generated_v1_0):
    data = _full_form()
    data["signer"]["name"] = {}
    expected = ["$.signer.name.first_name", "$.signer.name.last_name"]
    validate_required(data, expected, usda_ad_1047_generated_v1_0)


@pytest.mark.parametrize(
    ("path", "length"),
    [
        ("organization_name", 61),
        ("project_name", 61),
        ("signer.title", 46),
        ("signer.name.first_name", 36),
        ("signer.name.last_name", 61),
    ],
)
def test_field_rejects_answer_past_max_length(path, length, usda_ad_1047_generated_v1_0):
    data = _full_form()
    *parents, field = path.split(".")
    target = data
    for parent in parents:
        target = target[parent]
    target[field] = "a" * length
    validate_max_length(data, [f"$.{path}"], usda_ad_1047_generated_v1_0)


def test_date_signed_rejects_non_date(usda_ad_1047_generated_v1_0):
    data = _full_form()
    data["signer"]["date_signed"] = "11/02/2026"
    assert _issues(data, usda_ad_1047_generated_v1_0) == [("format", "$.signer.date_signed")]
