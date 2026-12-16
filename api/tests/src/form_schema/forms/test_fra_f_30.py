"""Tests for the FRA F 30 generated from forms/specs.

There is no hand-written form to compare it with, so these check its JSON Schema directly.
"""

import copy

import pytest

from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from tests.src.form_schema.forms.conftest import validate_max_length, validate_required

# Every question answered, plus the signature and date Grants.gov fills in on submission.
_FULL_FORM = {
    "places_of_performance": [
        "1200 New Jersey Avenue SE, Washington, DC 20590",
        "55 Rail Yard Road, Altoona, Blair County, PA 16601",
        "9 Depot Street, Ogden, Weber County, UT 84401",
    ],
    "workplaces_not_identified": True,
    "exceeds_lobbying_threshold": True,
    "signer": {
        "name_and_title": "Jordan Park, Chief Financial Officer",
        "signature": "Jordan Park",
        "date_signed": "2026-11-02",
    },
}


def _full_form() -> dict:
    return copy.deepcopy(_FULL_FORM)


def _issues(data: dict, form) -> list[tuple[str, str]]:
    return [(issue.type, issue.field) for issue in validate_json_schema_for_form(data, form)]


def test_full_form_is_valid(fra_f_30_generated_v1_0):
    validate_required(_full_form(), [], fra_f_30_generated_v1_0)


def test_form_with_only_signer_is_valid(fra_f_30_generated_v1_0):
    data = {"signer": {"name_and_title": "Jordan Park, Chief Financial Officer"}}
    validate_required(data, [], fra_f_30_generated_v1_0)


def test_empty_form_requires_signer(fra_f_30_generated_v1_0):
    validate_required({}, ["$.signer"], fra_f_30_generated_v1_0)


def test_signer_requires_name_and_title(fra_f_30_generated_v1_0):
    validate_required({"signer": {}}, ["$.signer.name_and_title"], fra_f_30_generated_v1_0)


def test_places_of_performance_allow_at_most_three(fra_f_30_generated_v1_0):
    data = _full_form()
    data["places_of_performance"].append("1 Extra Street, Reno, NV 89501")
    assert _issues(data, fra_f_30_generated_v1_0) == [("maxItems", "$.places_of_performance")]


@pytest.mark.parametrize(
    ("path", "json_path"),
    [
        (("places_of_performance", 0), "$.places_of_performance[0]"),
        (("signer", "name_and_title"), "$.signer.name_and_title"),
    ],
)
def test_field_rejects_answer_past_max_length(path, json_path, fra_f_30_generated_v1_0):
    data = _full_form()
    data[path[0]][path[1]] = "a" * 201
    validate_max_length(data, [json_path], fra_f_30_generated_v1_0)


@pytest.mark.parametrize("box", ["workplaces_not_identified", "exceeds_lobbying_threshold"])
def test_checkbox_must_be_yes_or_no(box, fra_f_30_generated_v1_0):
    data = {**_full_form(), box: "Yes"}
    assert _issues(data, fra_f_30_generated_v1_0) == [("type", f"$.{box}")]
