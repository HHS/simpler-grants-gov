"""Tests for the ED SF-424 Supplement generated from forms/specs.

There is no hand-written form to compare it with, so these check its JSON Schema directly.
Item 3a asks N/A as a third answer; the XML mapping writes NotApplicable or IsNewGrantee from
it.
"""

import copy

import pytest

from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from tests.src.form_schema.forms.conftest import validate_max_length, validate_required
from tests.src.form_schema.forms.ui_rule_conditions import condition_is_met, ui_rule

# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

_NOT_APPLICABLE = (
    "N/A. This item is not applicable because the program competition’s notice inviting "
    "applications (NIA) does not include a definition “New Potential Grantee.” This item is not "
    "applicable when the program competition’s NIA does not include the definition."
)

_DIRECTOR = {
    "name": {"prefix": "Dr.", "first_name": "Maria", "last_name": "Chen"},
    "level_of_effort": 25,
    "address": {
        "street1": "400 Maryland Ave SW",
        "city": "Washington",
        "state": "DC: District of Columbia",
        "zip_code": "202020001",
        "country": "USA: UNITED STATES",
    },
    "phone": "202-555-0101",
    "email": "maria.chen@example.edu",
}

_FULL_FORM = {
    "contacts": {"project_director": {**_DIRECTOR, "alternate_email": "mchen@example.org"}},
    "identifiers": {"ope_id": "00123400", "school_id": "S-1", "district_id": "D-1"},
    "gepa_assurance": {"assured": True, "page_numbers": "8-9"},
    "new_potential_grantee": {"answer": "Yes"},
    "human_subjects": {
        "involved": True,
        "exempt": True,
        "exemptions": {"exemption1": True, "exemption4": True},
    },
    "babaa": {
        "applicability": (
            "This application IS subject to the BABAA domestic sourcing requirements, because "
            "the proposed grant project described in this application includes the following "
            "infrastructure projects or activities:"
        ),
        "construction": True,
        "page_numbers": "12-14",
    },
}

_MINIMAL = {
    "contacts": {"project_director": _DIRECTOR},
    "gepa_assurance": {"assured": True, "page_numbers": "5"},
    "new_potential_grantee": {"answer": _NOT_APPLICABLE},
    "human_subjects": {"involved": False},
}


def _full_form() -> dict:
    return copy.deepcopy(_FULL_FORM)


def _issues(data: dict, form) -> list[tuple[str, str]]:
    return [(issue.type, issue.field) for issue in validate_json_schema_for_form(data, form)]


# ---------------------------------------------------------------------------
# Valid form tests
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("data", [_FULL_FORM, _MINIMAL], ids=["full", "minimal"])
def test_answered_form_is_valid(data, ed_sf424_supplement_generated_v4_1):
    validate_required(copy.deepcopy(data), [], ed_sf424_supplement_generated_v4_1)


# ---------------------------------------------------------------------------
# Required field tests
# ---------------------------------------------------------------------------


def test_empty_form_requires_every_section(ed_sf424_supplement_generated_v4_1):
    validate_required(
        {},
        ["$.contacts", "$.gepa_assurance", "$.new_potential_grantee", "$.human_subjects"],
        ed_sf424_supplement_generated_v4_1,
    )


@pytest.mark.parametrize("field", ["name", "level_of_effort", "address", "phone", "email"])
def test_requires_project_director_answer(field, ed_sf424_supplement_generated_v4_1):
    data = _full_form()
    del data["contacts"]["project_director"][field]
    validate_required(
        data, [f"$.contacts.project_director.{field}"], ed_sf424_supplement_generated_v4_1
    )


@pytest.mark.parametrize("field", ["assured", "page_numbers"])
def test_requires_gepa_assurance_answer(field, ed_sf424_supplement_generated_v4_1):
    data = _full_form()
    del data["gepa_assurance"][field]
    validate_required(data, [f"$.gepa_assurance.{field}"], ed_sf424_supplement_generated_v4_1)


def test_requires_new_potential_grantee_answer(ed_sf424_supplement_generated_v4_1):
    data = _full_form()
    data["new_potential_grantee"] = {}
    validate_required(data, ["$.new_potential_grantee.answer"], ed_sf424_supplement_generated_v4_1)


def test_human_subjects_research_requires_exempt_answer(ed_sf424_supplement_generated_v4_1):
    data = _full_form()
    del data["human_subjects"]["exempt"]
    validate_required(data, ["$.human_subjects.exempt"], ed_sf424_supplement_generated_v4_1)


@pytest.mark.parametrize("field", ["zip_code", "state"])
def test_us_address_requires_answer(field, ed_sf424_supplement_generated_v4_1):
    data = _full_form()
    del data["contacts"]["project_director"]["address"][field]
    validate_required(
        data,
        [f"$.contacts.project_director.address.{field}"],
        ed_sf424_supplement_generated_v4_1,
    )


# ---------------------------------------------------------------------------
# Field value tests
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("keys", "length"),
    [
        (("identifiers", "ope_id"), 256),
        (("identifiers", "school_id"), 256),
        (("identifiers", "district_id"), 256),
        (("gepa_assurance", "page_numbers"), 256),
        (("babaa", "page_numbers"), 256),
        (("contacts", "project_director", "phone"), 26),
        (("contacts", "project_director", "name", "prefix"), 11),
        (("contacts", "project_director", "name", "first_name"), 36),
        (("contacts", "project_director", "name", "middle_name"), 26),
        (("contacts", "project_director", "name", "last_name"), 61),
        (("contacts", "project_director", "name", "suffix"), 11),
        (("contacts", "project_director", "address", "street1"), 56),
        (("contacts", "project_director", "address", "street2"), 56),
        (("contacts", "project_director", "address", "city"), 36),
        (("contacts", "project_director", "address", "county"), 31),
        (("contacts", "project_director", "fax"), 26),
    ],
)
def test_answer_rejects_value_past_max_length(keys, length, ed_sf424_supplement_generated_v4_1):
    data = _full_form()
    target = data
    for key in keys[:-1]:
        target = target[key]
    target[keys[-1]] = "1" * length
    validate_max_length(data, ["$." + ".".join(keys)], ed_sf424_supplement_generated_v4_1)


@pytest.mark.parametrize(
    ("keys", "value", "issue"),
    [
        (("contacts", "project_director", "level_of_effort"), -1, "minimum"),
        (("contacts", "project_director", "level_of_effort"), 101, "maximum"),
    ],
)
def test_number_rejects_value_outside_range(keys, value, issue, ed_sf424_supplement_generated_v4_1):
    data = _full_form()
    target = data
    for key in keys[:-1]:
        target = target[key]
    target[keys[-1]] = value
    assert _issues(data, ed_sf424_supplement_generated_v4_1) == [(issue, "$." + ".".join(keys))]


def test_us_zip_code_rejects_five_digits(ed_sf424_supplement_generated_v4_1):
    data = _full_form()
    data["contacts"]["project_director"]["address"]["zip_code"] = "20202"
    assert _issues(data, ed_sf424_supplement_generated_v4_1) == [
        ("minLength", "$.contacts.project_director.address.zip_code")
    ]


def test_unchecked_gepa_assurance_is_rejected(ed_sf424_supplement_generated_v4_1):
    data = _full_form()
    data["gepa_assurance"]["assured"] = False
    assert _issues(data, ed_sf424_supplement_generated_v4_1) == [
        ("const", "$.gepa_assurance.assured")
    ]


def test_new_potential_grantee_answer_rejects_xml_code(ed_sf424_supplement_generated_v4_1):
    data = _full_form()
    data["new_potential_grantee"]["answer"] = "Y: Yes"
    assert _issues(data, ed_sf424_supplement_generated_v4_1) == [
        ("enum", "$.new_potential_grantee.answer")
    ]


_HUMAN_SUBJECTS = "#/properties/human_subjects/properties"


@pytest.mark.parametrize(
    "involved,exempt,exemptions_enabled,assurance_enabled",
    [
        (True, True, True, False),
        (True, False, False, True),
        (False, True, False, False),
        (False, False, False, False),
    ],
    ids=["exempt research", "covered research", "no research, exempt", "no research, covered"],
)
def test_exemptions_and_assurance_enabled_only_for_human_subjects_research(
    involved, exempt, exemptions_enabled, assurance_enabled, ed_sf424_supplement_generated_v4_1
):
    form = ed_sf424_supplement_generated_v4_1
    answers = {"human_subjects": {"involved": involved, "exempt": exempt}}
    exemptions = ui_rule(form, label="Provide Exemption(s) #(s)")
    assurance = ui_rule(form, scope=f"{_HUMAN_SUBJECTS}/assurance_number")
    assert condition_is_met(exemptions["condition"], answers) is exemptions_enabled
    assert condition_is_met(assurance["condition"], answers) is assurance_enabled
