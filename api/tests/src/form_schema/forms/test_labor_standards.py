"""Tests for the Assurances as to Labor Standards generated from forms/specs.

There is no hand-written form to compare it with, so these check its JSON Schema directly.
"""

from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from tests.src.form_schema.forms.conftest import validate_max_length, validate_required

# The institution's name, plus the signature and date Grants.gov fills in on submission.
_FULL_FORM = {
    "organization_name": "Lakeside Historical Society",
    "signature": "Pat Rivera",
    "date_signed": "2026-11-02",
}


def _issues(data: dict, form) -> list[tuple[str, str]]:
    return [(issue.type, issue.field) for issue in validate_json_schema_for_form(data, form)]


def test_full_form_is_valid(labor_standards_generated_v1_0):
    validate_required(dict(_FULL_FORM), [], labor_standards_generated_v1_0)


def test_form_without_signature_and_date_is_valid(labor_standards_generated_v1_0):
    data = {"organization_name": _FULL_FORM["organization_name"]}
    validate_required(data, [], labor_standards_generated_v1_0)


def test_empty_form_requires_organization_name(labor_standards_generated_v1_0):
    validate_required({}, ["$.organization_name"], labor_standards_generated_v1_0)


def test_organization_name_rejects_answer_past_max_length(labor_standards_generated_v1_0):
    data = {**_FULL_FORM, "organization_name": "a" * 61}
    validate_max_length(data, ["$.organization_name"], labor_standards_generated_v1_0)


def test_date_signed_rejects_non_date(labor_standards_generated_v1_0):
    data = {**_FULL_FORM, "date_signed": "11/02/2026"}
    assert _issues(data, labor_standards_generated_v1_0) == [("format", "$.date_signed")]
