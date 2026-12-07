"""Tests for the NSF Cover Page generated from forms/specs.

There is no hand-written form to compare it with, so these check its JSON Schema directly.
The opportunity's number and closing date are pre-populated; the tests answer them as the
API would.
"""

import copy

import pytest

from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from tests.src.form_schema.forms.conftest import validate_max_length, validate_required

# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

_FULL_FORM = {
    "opportunity": {"number": "PD-24-1234", "closing_date": "2027-02-15"},
    "unit": {
        "division_code": "CMMI",
        "division_name": "Civil, Mechanical & Mfg",
        "program_code": "1504",
        "program_name": "GOALI",
    },
    "current_or_previous_pi": True,
    "other_information": {"off_site_research": True},
    "attachments": {
        "data_management_plan": "11111111-1111-4111-8111-111111111111",
        "mentoring_plan": "22222222-2222-4222-8222-222222222222",
        "goali_letter": "33333333-3333-4333-8333-333333333333",
    },
    "proposal_type": "GOALI",
    "aor_nsf_id": "000123456",
}


def _full_form() -> dict:
    return copy.deepcopy(_FULL_FORM)


def _issues(data: dict, form) -> list[tuple[str, str]]:
    return [(issue.type, issue.field) for issue in validate_json_schema_for_form(data, form)]


# ---------------------------------------------------------------------------
# Valid form tests
# ---------------------------------------------------------------------------


def test_full_form_is_valid(nsf_cover_page_generated_v2_3):
    validate_required(_full_form(), [], nsf_cover_page_generated_v2_3)


# ---------------------------------------------------------------------------
# Required field tests
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("keys", "path"),
    [
        (("unit", "division_code"), "$.unit.division_code"),
        (("unit", "program_code"), "$.unit.program_code"),
        (("attachments", "data_management_plan"), "$.attachments.data_management_plan"),
        (("proposal_type",), "$.proposal_type"),
        (("aor_nsf_id",), "$.aor_nsf_id"),
    ],
)
def test_requires_answer(keys, path, nsf_cover_page_generated_v2_3):
    data = _full_form()
    target = data
    for key in keys[:-1]:
        target = target[key]
    del target[keys[-1]]
    validate_required(data, [path], nsf_cover_page_generated_v2_3)


@pytest.mark.parametrize(
    ("proposal_type", "attachment"),
    [
        ("GOALI", "goali_letter"),
        ("RAPID", "concurrence_email"),
        ("EAGER", "concurrence_email"),
        ("RAISE", "concurrence_email"),
    ],
)
def test_proposal_type_requires_attachment(
    proposal_type, attachment, nsf_cover_page_generated_v2_3
):
    data = _full_form()
    data["proposal_type"] = proposal_type
    data["attachments"] = {"data_management_plan": "11111111-1111-4111-8111-111111111111"}
    validate_required(data, [f"$.attachments.{attachment}"], nsf_cover_page_generated_v2_3)


def test_research_proposal_requires_no_extra_attachment(nsf_cover_page_generated_v2_3):
    data = _full_form()
    data["proposal_type"] = "Research"
    data["attachments"] = {"data_management_plan": "11111111-1111-4111-8111-111111111111"}
    validate_required(data, [], nsf_cover_page_generated_v2_3)


def test_tribal_impacts_requires_first_tribal_attachment(nsf_cover_page_generated_v2_3):
    data = _full_form()
    data["other_information"]["tribal_impacts"] = True
    validate_required(data, ["$.attachments.tribal_impacts1"], nsf_cover_page_generated_v2_3)


# ---------------------------------------------------------------------------
# Field value tests
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("keys", "max_length"),
    [
        (("unit", "division_code"), 8),
        (("unit", "division_name"), 30),
        (("unit", "program_name"), 30),
    ],
)
def test_rejects_answer_past_max_length(keys, max_length, nsf_cover_page_generated_v2_3):
    data = _full_form()
    data[keys[0]][keys[1]] = "a" * (max_length + 1)
    validate_max_length(data, ["$." + ".".join(keys)], nsf_cover_page_generated_v2_3)


@pytest.mark.parametrize("program_code", ["1504", "157Y00"])
def test_program_code_accepts_four_or_six_characters(program_code, nsf_cover_page_generated_v2_3):
    data = _full_form()
    data["unit"]["program_code"] = program_code
    assert _issues(data, nsf_cover_page_generated_v2_3) == []


@pytest.mark.parametrize("program_code", ["150", "15040", "1504-0"])
def test_program_code_rejects_other_lengths(program_code, nsf_cover_page_generated_v2_3):
    data = _full_form()
    data["unit"]["program_code"] = program_code
    assert _issues(data, nsf_cover_page_generated_v2_3) == [("pattern", "$.unit.program_code")]


@pytest.mark.parametrize("aor_nsf_id", ["00012345", "0001234567", "a1b2c3d4e"])
def test_aor_nsf_id_rejects_anything_but_nine_capitals_or_digits(
    aor_nsf_id, nsf_cover_page_generated_v2_3
):
    data = _full_form()
    data["aor_nsf_id"] = aor_nsf_id
    assert _issues(data, nsf_cover_page_generated_v2_3) == [("pattern", "$.aor_nsf_id")]


@pytest.mark.parametrize("documents", [[], None], ids=["empty", "missing"])
def test_single_copy_documents_accepts_no_documents(documents, nsf_cover_page_generated_v2_3):
    # The page saves an untouched attachment list as [].
    data = _full_form()
    data["attachments"]["single_copy_documents"] = documents
    if documents is None:
        del data["attachments"]["single_copy_documents"]
    assert _issues(data, nsf_cover_page_generated_v2_3) == []


def test_single_copy_documents_rejects_more_than_100(nsf_cover_page_generated_v2_3):
    data = _full_form()
    data["attachments"]["single_copy_documents"] = [
        f"{i:08d}-aaaa-4bbb-8ccc-dddddddddddd" for i in range(101)
    ]
    assert _issues(data, nsf_cover_page_generated_v2_3) == [
        ("maxItems", "$.attachments.single_copy_documents")
    ]
