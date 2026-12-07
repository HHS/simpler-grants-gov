"""Tests for the NEH Institutional Profile generated from forms/specs.

There is no hand-written form to compare it with, so these check its JSON Schema directly.
Question 6 is one optional choice; the XML mapping writes NewToAgency and NewToProgram from it.
"""

import copy

import pytest

from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from tests.src.form_schema.forms.conftest import validate_required

# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

_FULL_FORM = {
    "profile": {
        "operating_budget": "below $250,000",
        "full_time_staff": "2 or less",
        "part_time_staff": "3 - 10",
        "volunteers": "11 - 20",
        "days_open": "120 or more",
    },
    "previous_applications": "This application is the first submitted by the organization to NEH.",
}

_PROFILE_FIELDS = [
    "operating_budget",
    "full_time_staff",
    "part_time_staff",
    "volunteers",
    "days_open",
]


def _full_form() -> dict:
    return copy.deepcopy(_FULL_FORM)


def _issues(data: dict, form) -> list[tuple[str, str]]:
    return [(issue.type, issue.field) for issue in validate_json_schema_for_form(data, form)]


# ---------------------------------------------------------------------------
# Valid form tests
# ---------------------------------------------------------------------------


def test_full_form_is_valid(neh_institutional_profile_generated_v1_0):
    validate_required(_full_form(), [], neh_institutional_profile_generated_v1_0)


def test_form_without_previous_applications_is_valid(neh_institutional_profile_generated_v1_0):
    data = _full_form()
    del data["previous_applications"]
    validate_required(data, [], neh_institutional_profile_generated_v1_0)


# ---------------------------------------------------------------------------
# Required field tests
# ---------------------------------------------------------------------------


def test_empty_form_requires_profile(neh_institutional_profile_generated_v1_0):
    validate_required({}, ["$.profile"], neh_institutional_profile_generated_v1_0)


@pytest.mark.parametrize("field", _PROFILE_FIELDS)
def test_requires_profile_answer(field, neh_institutional_profile_generated_v1_0):
    data = _full_form()
    del data["profile"][field]
    validate_required(data, [f"$.profile.{field}"], neh_institutional_profile_generated_v1_0)


# ---------------------------------------------------------------------------
# Field value tests
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("keys", "path"),
    [
        (("profile", "operating_budget"), "$.profile.operating_budget"),
        (("profile", "full_time_staff"), "$.profile.full_time_staff"),
        (("profile", "days_open"), "$.profile.days_open"),
        (("previous_applications",), "$.previous_applications"),
    ],
)
def test_answer_rejects_value_outside_options(keys, path, neh_institutional_profile_generated_v1_0):
    data = _full_form()
    target = data
    for key in keys[:-1]:
        target = target[key]
    target[keys[-1]] = "Y: Yes"
    assert _issues(data, neh_institutional_profile_generated_v1_0) == [("enum", path)]
