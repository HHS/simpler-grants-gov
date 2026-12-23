"""Tests for the NIFA Supplemental Information form generated from forms/specs.

There is no hand-written form to compare it with, so these check its JSON Schema directly.
The opportunity's title and number are pre-populated; the tests answer them as the API would.
"""

import copy

import pytest

from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from tests.src.form_schema.forms.conftest import validate_max_length, validate_required

# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

_FULL_FORM = {
    "opportunity": {
        "title": "Agriculture and Food Research Initiative - Foundational and Applied Science",
        "number": "USDA-NIFA-AFRI-010000",
        "program_name": "Plant Health and Production",
        "program_code": "A1101",
    },
    "applicant": {
        "type": "H: Public/State Controlled Institution of Higher Education",
        "additional_type": "1862 Land-Grant University",
        "supplemental_types": {
            "agricultural_experiment_station": True,
            "cooperative_extension_service": True,
        },
        "has_asap_id": True,
        "asap_recipient_id": "1234567",
    },
    "keywords": "soil health, cover crops, nitrogen",
    "research_of_concern": False,
    "conflict_of_interest_list": "5b9f5a3e-2d61-4f55-9d0b-0d2b1f8c4e11",
}


def _full_form() -> dict:
    return copy.deepcopy(_FULL_FORM)


def _issues(data: dict, form) -> list[tuple[str, str]]:
    return [(issue.type, issue.field) for issue in validate_json_schema_for_form(data, form)]


# ---------------------------------------------------------------------------
# Valid form tests
# ---------------------------------------------------------------------------


def test_full_form_is_valid(nifa_supplemental_information_generated_v1_3):
    validate_required(_full_form(), [], nifa_supplemental_information_generated_v1_3)


def test_nonprofit_without_asap_id_is_valid(nifa_supplemental_information_generated_v1_3):
    data = _full_form()
    data["applicant"] = {
        "type": "M: Nonprofit with 501C3 IRS Status (Other than Institution of Higher Education)",
        "has_asap_id": False,
    }
    del data["conflict_of_interest_list"]
    validate_required(data, [], nifa_supplemental_information_generated_v1_3)


# ---------------------------------------------------------------------------
# Required field tests
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("keys", "path"),
    [
        (("opportunity", "program_name"), "$.opportunity.program_name"),
        (("opportunity", "program_code"), "$.opportunity.program_code"),
        (("applicant", "type"), "$.applicant.type"),
        (("applicant", "has_asap_id"), "$.applicant.has_asap_id"),
        (("keywords",), "$.keywords"),
        (("research_of_concern",), "$.research_of_concern"),
    ],
)
def test_requires_answer(keys, path, nifa_supplemental_information_generated_v1_3):
    data = _full_form()
    target = data
    for key in keys[:-1]:
        target = target[key]
    del target[keys[-1]]
    validate_required(data, [path], nifa_supplemental_information_generated_v1_3)


@pytest.mark.parametrize(
    "applicant_type",
    [
        "H: Public/State Controlled Institution of Higher Education",
        "X: Other (specify)",
    ],
)
def test_applicant_type_requires_additional_type(
    applicant_type, nifa_supplemental_information_generated_v1_3
):
    data = _full_form()
    data["applicant"]["type"] = applicant_type
    del data["applicant"]["additional_type"]
    validate_required(
        data, ["$.applicant.additional_type"], nifa_supplemental_information_generated_v1_3
    )


def test_asap_id_requires_recipient_id(nifa_supplemental_information_generated_v1_3):
    data = _full_form()
    del data["applicant"]["asap_recipient_id"]
    validate_required(
        data, ["$.applicant.asap_recipient_id"], nifa_supplemental_information_generated_v1_3
    )


# ---------------------------------------------------------------------------
# Field value tests
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("keys", "max_length"),
    [
        (("opportunity", "program_name"), 80),
        (("opportunity", "program_code"), 5),
        (("applicant", "asap_recipient_id"), 8),
        (("keywords",), 100),
    ],
)
def test_rejects_answer_past_max_length(
    keys, max_length, nifa_supplemental_information_generated_v1_3
):
    data = _full_form()
    target = data
    for key in keys[:-1]:
        target = target[key]
    target[keys[-1]] = "a" * (max_length + 1)
    validate_max_length(data, ["$." + ".".join(keys)], nifa_supplemental_information_generated_v1_3)


def test_additional_type_rejects_unlisted_answer(nifa_supplemental_information_generated_v1_3):
    data = _full_form()
    data["applicant"]["additional_type"] = "Land-Grant University"
    assert _issues(data, nifa_supplemental_information_generated_v1_3) == [
        ("enum", "$.applicant.additional_type")
    ]


def test_research_of_concern_rejects_xml_code(nifa_supplemental_information_generated_v1_3):
    data = _full_form()
    data["research_of_concern"] = "N: No"
    assert _issues(data, nifa_supplemental_information_generated_v1_3) == [
        ("type", "$.research_of_concern")
    ]
