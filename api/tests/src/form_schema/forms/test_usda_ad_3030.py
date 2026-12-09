"""Tests for the USDA AD-3030 generated from forms/specs.

There is no hand-written form to compare it with, so these check its JSON Schema directly.
"""

import copy

import pytest

from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from tests.src.form_schema.forms.conftest import validate_max_length, validate_required

# Every question answered, plus the signature and date Grants.gov fills in on submission.
_FULL_FORM = {
    "organization_name": "Prairie Grain Cooperative, Inc.",
    "applicant_address": "100 Elevator Road, Ames, IA 50011",
    "tax_id_number": "6789",
    "applicant_felony": False,
    "unpaid_federal_tax": False,
    "signer": {
        "title": "Chief Financial Officer",
        "signature": "Jordan Park",
        "date_signed": "2026-11-02",
    },
}


def _full_form() -> dict:
    return copy.deepcopy(_FULL_FORM)


def _issues(data: dict, form) -> list[tuple[str, str]]:
    return [(issue.type, issue.field) for issue in validate_json_schema_for_form(data, form)]


def test_full_form_is_valid(usda_ad_3030_generated_v2_0):
    validate_required(_full_form(), [], usda_ad_3030_generated_v2_0)


def test_form_without_signature_and_date_is_valid(usda_ad_3030_generated_v2_0):
    data = _full_form()
    data["signer"] = {"title": "Chief Financial Officer"}
    validate_required(data, [], usda_ad_3030_generated_v2_0)


def test_empty_form_requires_every_question(usda_ad_3030_generated_v2_0):
    expected = [
        "$.organization_name",
        "$.applicant_address",
        "$.tax_id_number",
        "$.applicant_felony",
        "$.unpaid_federal_tax",
        "$.signer",
    ]
    validate_required({}, expected, usda_ad_3030_generated_v2_0)


def test_signer_requires_title(usda_ad_3030_generated_v2_0):
    data = _full_form()
    data["signer"] = {}
    validate_required(data, ["$.signer.title"], usda_ad_3030_generated_v2_0)


@pytest.mark.parametrize(
    ("path", "length"),
    [("organization_name", 141), ("applicant_address", 301), ("signer.title", 46)],
)
def test_field_rejects_answer_past_max_length(path, length, usda_ad_3030_generated_v2_0):
    data = _full_form()
    *parents, field = path.split(".")
    target = data
    for parent in parents:
        target = target[parent]
    target[field] = "a" * length
    validate_max_length(data, [f"$.{path}"], usda_ad_3030_generated_v2_0)


@pytest.mark.parametrize("digits", ["678", "67890", "67a9"])
def test_tax_id_number_must_be_four_digits(digits, usda_ad_3030_generated_v2_0):
    data = {**_full_form(), "tax_id_number": digits}
    issues = _issues(data, usda_ad_3030_generated_v2_0)
    assert issues
    assert {field for _, field in issues} == {"$.tax_id_number"}


@pytest.mark.parametrize("question", ["applicant_felony", "unpaid_federal_tax"])
def test_question_must_be_yes_or_no(question, usda_ad_3030_generated_v2_0):
    data = {**_full_form(), question: "No"}
    assert _issues(data, usda_ad_3030_generated_v2_0) == [("type", f"$.{question}")]
