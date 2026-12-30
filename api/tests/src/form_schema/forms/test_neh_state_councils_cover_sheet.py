"""Tests for the Supplementary Cover Sheet for NEH State Councils generated from forms/specs.

There is no hand-written form to compare it with, so these check its JSON Schema directly.
Each list answer is stored as its label; the XML mapping writes NEH's numeric code.
"""

import copy

import pytest

from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from tests.src.form_schema.forms.conftest import validate_max_length, validate_required

# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

_FULL_FORM = {
    "contacts": {"project_director": {"field_of_study": "Literature: American Literature"}},
    "applicant": {"type": "Cal Humanities"},
    "application": {"application_type": "Supplement", "prior_award_number": "SO-123456-26"},
    "classification": {
        "disciplines": [
            "Literature: American Literature",
            "History: U.S. History",
            "Arts: General",
        ]
    },
}

_NEW_APPLICATION = {
    "contacts": {"project_director": {"field_of_study": "Arts: General"}},
    "applicant": {"type": "Alabama Humanities Foundation"},
    "application": {"application_type": "New"},
    "classification": {"disciplines": ["History: U.S. History"]},
}


def _full_form() -> dict:
    return copy.deepcopy(_FULL_FORM)


def _issues(data: dict, form) -> list[tuple[str, str]]:
    return [(issue.type, issue.field) for issue in validate_json_schema_for_form(data, form)]


# ---------------------------------------------------------------------------
# Valid form tests
# ---------------------------------------------------------------------------


def test_full_form_is_valid(neh_state_councils_cover_sheet_generated_v1_0):
    validate_required(_full_form(), [], neh_state_councils_cover_sheet_generated_v1_0)


def test_new_application_without_prior_award_number_is_valid(
    neh_state_councils_cover_sheet_generated_v1_0,
):
    validate_required(
        copy.deepcopy(_NEW_APPLICATION), [], neh_state_councils_cover_sheet_generated_v1_0
    )


# ---------------------------------------------------------------------------
# Required field tests
# ---------------------------------------------------------------------------


def test_empty_form_requires_every_section(neh_state_councils_cover_sheet_generated_v1_0):
    validate_required(
        {},
        ["$.contacts", "$.applicant", "$.application", "$.classification"],
        neh_state_councils_cover_sheet_generated_v1_0,
    )


@pytest.mark.parametrize(
    ("section", "field", "path"),
    [
        ("contacts", "project_director", "$.contacts.project_director"),
        ("applicant", "type", "$.applicant.type"),
        ("application", "application_type", "$.application.application_type"),
        ("classification", "disciplines", "$.classification.disciplines"),
    ],
)
def test_requires_answer(section, field, path, neh_state_councils_cover_sheet_generated_v1_0):
    data = _full_form()
    del data[section][field]
    validate_required(data, [path], neh_state_councils_cover_sheet_generated_v1_0)


def test_supplement_requires_prior_award_number(neh_state_councils_cover_sheet_generated_v1_0):
    data = _full_form()
    del data["application"]["prior_award_number"]
    validate_required(
        data, ["$.application.prior_award_number"], neh_state_councils_cover_sheet_generated_v1_0
    )


# ---------------------------------------------------------------------------
# Field value tests
# ---------------------------------------------------------------------------


def test_prior_award_number_rejects_answer_past_max_length(
    neh_state_councils_cover_sheet_generated_v1_0,
):
    data = _full_form()
    data["application"]["prior_award_number"] = "a" * 51
    validate_max_length(
        data, ["$.application.prior_award_number"], neh_state_councils_cover_sheet_generated_v1_0
    )


@pytest.mark.parametrize(
    ("disciplines", "issue"),
    [
        ([], "minItems"),
        (
            [
                "Arts: General",
                "History: U.S. History",
                "Literature: American Literature",
                "Philosophy: Ethics",
            ],
            "maxItems",
        ),
        (["Arts: General", "Arts: General"], "uniqueItems"),
    ],
    ids=["none", "four", "repeated"],
)
def test_disciplines_reject_list_outside_one_to_three_distinct_fields(
    disciplines, issue, neh_state_councils_cover_sheet_generated_v1_0
):
    data = _full_form()
    data["classification"]["disciplines"] = disciplines
    assert _issues(data, neh_state_councils_cover_sheet_generated_v1_0) == [
        (issue, "$.classification.disciplines")
    ]


@pytest.mark.parametrize(
    ("keys", "path"),
    [
        (
            ("contacts", "project_director", "field_of_study"),
            "$.contacts.project_director.field_of_study",
        ),
        (("applicant", "type"), "$.applicant.type"),
        (("classification", "disciplines", 0), "$.classification.disciplines[0]"),
    ],
)
def test_list_answer_rejects_xml_code(keys, path, neh_state_councils_cover_sheet_generated_v1_0):
    data = _full_form()
    target = data
    for key in keys[:-1]:
        target = target[key]
    target[keys[-1]] = "117"
    assert _issues(data, neh_state_councils_cover_sheet_generated_v1_0) == [("enum", path)]
