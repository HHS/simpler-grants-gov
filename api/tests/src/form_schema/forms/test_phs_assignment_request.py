"""Tests for the PHS Assignment Request Form generated from forms/specs.

There is no hand-written form to compare it with, so these check its JSON Schema directly.
Every question is optional.
"""

import copy

import pytest

from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from tests.src.form_schema.forms.conftest import validate_max_length, validate_required

# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

_FULL_FORM = {
    "awarding_components": ["NCI", "NIAID", "NHLBI"],
    "study_sections": ["AIRT", "CAMP", "MEDI"],
    "rationale": "The project studies immune responses to tumors. We spoke with Dr. Lee.",
    "expertise_areas": [
        "Tumor immunology",
        "Immunotherapy",
        "Biostatistics",
        "Clinical trials",
        "Genomics",
    ],
    "reviewers_to_avoid": "Dr. Smith, who leads a competing trial.",
}

# The longest answer each list item accepts.
LIST_ITEM_MAX_LENGTHS = [
    ("awarding_components", 7),
    ("study_sections", 20),
    ("expertise_areas", 40),
]

LIST_MAX_ITEMS = [
    ("awarding_components", 3),
    ("study_sections", 3),
    ("expertise_areas", 5),
]


def _full_form() -> dict:
    return copy.deepcopy(_FULL_FORM)


def _issues(data: dict, form) -> list[tuple[str, str]]:
    return [(issue.type, issue.field) for issue in validate_json_schema_for_form(data, form)]


# ---------------------------------------------------------------------------
# Valid form tests
# ---------------------------------------------------------------------------


def test_full_form_is_valid(phs_assignment_request_generated_v4_0):
    validate_required(_full_form(), [], phs_assignment_request_generated_v4_0)


def test_empty_form_is_valid(phs_assignment_request_generated_v4_0):
    validate_required({}, [], phs_assignment_request_generated_v4_0)


# ---------------------------------------------------------------------------
# Field value tests
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(("field", "max_length"), LIST_ITEM_MAX_LENGTHS)
def test_list_item_rejects_answer_past_max_length(
    field, max_length, phs_assignment_request_generated_v4_0
):
    data = _full_form()
    data[field][0] = "a" * (max_length + 1)
    validate_max_length(data, [f"$.{field}[0]"], phs_assignment_request_generated_v4_0)


@pytest.mark.parametrize("field", ["rationale", "reviewers_to_avoid"])
def test_explanation_rejects_answer_past_max_length(field, phs_assignment_request_generated_v4_0):
    data = _full_form()
    data[field] = "a" * 1001
    validate_max_length(data, [f"$.{field}"], phs_assignment_request_generated_v4_0)


@pytest.mark.parametrize(("field", "max_items"), LIST_MAX_ITEMS)
def test_list_rejects_more_entries_than_xsd_elements(
    field, max_items, phs_assignment_request_generated_v4_0
):
    data = _full_form()
    data[field] = ["A"] * (max_items + 1)
    assert _issues(data, phs_assignment_request_generated_v4_0) == [("maxItems", f"$.{field}")]


@pytest.mark.parametrize(("field", "_max_length"), LIST_ITEM_MAX_LENGTHS)
def test_list_item_rejects_empty_answer(field, _max_length, phs_assignment_request_generated_v4_0):
    data = _full_form()
    data[field][0] = ""
    assert _issues(data, phs_assignment_request_generated_v4_0) == [("minLength", f"$.{field}[0]")]
