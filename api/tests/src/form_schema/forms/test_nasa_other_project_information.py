import pytest

from src.form_schema.forms.nasa_other_project_information_generated import FORM_JSON_SCHEMA
from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from src.services.applications.application_validation import (
    ApplicationAction,
    validate_application_form,
)
from src.validation.validation_constants import ValidationErrorType
from tests.lib.data_factories import setup_application_for_form_validation

FILLED, MINIMAL = FORM_JSON_SCHEMA["examples"]


@pytest.mark.parametrize("answers", [FILLED, MINIMAL], ids=["filled", "no-optional-answers"])
def test_nasa_other_project_information_examples(
    answers, nasa_other_project_information_generated_v1_0
):
    assert (
        validate_json_schema_for_form(answers, nasa_other_project_information_generated_v1_0) == []
    )


def test_empty_form_requires_all_three_questions(nasa_other_project_information_generated_v1_0):
    issues = validate_json_schema_for_form({}, nasa_other_project_information_generated_v1_0)
    assert {(issue.type, issue.field) for issue in issues} == {
        ("required", "$.civil_service"),
        ("required", "$.historic_impact"),
        ("required", "$.project_international_participation"),
    }


@pytest.mark.parametrize(
    ("section", "answers", "missing_fields"),
    [
        (
            "civil_service",
            {"answer": True},
            {"fiscal_year1", "full_time_equivalents1"},
        ),
        (
            "historic_impact",
            {"answer": True},
            {"explanation"},
        ),
        (
            "project_international_participation",
            {"answer": True, "roles": ["Facility"]},
            {"explanation"},
        ),
    ],
)
def test_yes_requires_followup(
    section, answers, missing_fields, nasa_other_project_information_generated_v1_0
):
    issues = validate_json_schema_for_form(
        {**MINIMAL, section: answers}, nasa_other_project_information_generated_v1_0
    )
    assert {(issue.type, issue.field) for issue in issues} == {
        ("required", f"$.{section}.{field}") for field in missing_fields
    }


@pytest.mark.parametrize(
    ("selection", "expected"),
    [
        ({}, [("required", "roles")]),
        ({"roles": []}, [("minItems", "roles")]),
        ({"roles": ["Other"]}, [("enum", "roles[0]")]),
        ({"roles": ["PI", "PI"]}, [("uniqueItems", "roles")]),
        ({"roles": ["PI"] * 6}, [("maxItems", "roles"), ("uniqueItems", "roles")]),
    ],
)
def test_invalid_roles_report_on_the_selection(
    selection,
    expected,
    nasa_other_project_information_generated_v1_0,
):
    answers = {
        **MINIMAL,
        "project_international_participation": {
            "answer": True,
            "explanation": "Partner will supply a facility.",
            **selection,
        },
    }
    issues = validate_json_schema_for_form(answers, nasa_other_project_information_generated_v1_0)
    assert {(issue.type, issue.field) for issue in issues} == {
        (rule, f"$.project_international_participation.{field}") for rule, field in expected
    }


@pytest.mark.parametrize("field", ["appendices", "endorsement_letters", "irb_and_acuc_letters"])
def test_upload_list_limit(field, nasa_other_project_information_generated_v1_0):
    uploads = [f"00000000-0000-4000-8000-{i:012d}" for i in range(101)]
    answers = {**MINIMAL, field: uploads[:100]}
    assert (
        validate_json_schema_for_form(answers, nasa_other_project_information_generated_v1_0) == []
    )
    answers[field] = uploads
    issues = validate_json_schema_for_form(answers, nasa_other_project_information_generated_v1_0)
    assert [(issue.type, issue.field) for issue in issues] == [("maxItems", f"$.{field}")]


@pytest.mark.parametrize(
    ("field", "invalid_value", "error_path"),
    [
        ("program_specific_data", "not-a-file-id", "$.program_specific_data"),
        ("appendices", ["not-a-file-id"], "$.appendices[0]"),
        ("endorsement_letters", ["not-a-file-id"], "$.endorsement_letters[0]"),
        ("irb_and_acuc_letters", ["not-a-file-id"], "$.irb_and_acuc_letters[0]"),
    ],
)
def test_each_upload_slot_requires_a_file_id(
    field, invalid_value, error_path, nasa_other_project_information_generated_v1_0
):
    issues = validate_json_schema_for_form(
        {**MINIMAL, field: invalid_value}, nasa_other_project_information_generated_v1_0
    )
    assert [(issue.type, issue.field) for issue in issues] == [("format", error_path)]


@pytest.mark.parametrize("belongs_to_application", [True, False])
def test_program_specific_data_attachment_must_belong_to_application(
    belongs_to_application, enable_factory_create, nasa_other_project_information_generated_v1_0
):
    attachment_id = FILLED["program_specific_data"]
    application_form = setup_application_for_form_validation(
        {**MINIMAL, "program_specific_data": attachment_id},
        json_schema=nasa_other_project_information_generated_v1_0.form_json_schema,
        rule_schema=nasa_other_project_information_generated_v1_0.form_rule_schema,
        attachment_ids=[attachment_id] if belongs_to_application else [],
    )
    errors = validate_application_form(application_form, ApplicationAction.MODIFY)
    assert [(error.type, error.field) for error in errors] == (
        []
        if belongs_to_application
        else [(ValidationErrorType.UNKNOWN_APPLICATION_ATTACHMENT, "$.program_specific_data")]
    )


@pytest.mark.parametrize("year", range(2, 7))
def test_additional_fiscal_year_requires_its_effort(
    year, nasa_other_project_information_generated_v1_0
):
    service = {
        "answer": True,
        "fiscal_year1": "2021",
        "full_time_equivalents1": "1",
        f"fiscal_year{year}": "2020",
    }
    answers = {**MINIMAL, "civil_service": service}
    errors = validate_json_schema_for_form(answers, nasa_other_project_information_generated_v1_0)
    assert [(e.type, e.field) for e in errors] == [
        ("required", f"$.civil_service.full_time_equivalents{year}")
    ]
    service[f"full_time_equivalents{year}"] = "0"
    assert (
        validate_json_schema_for_form(answers, nasa_other_project_information_generated_v1_0) == []
    )


@pytest.mark.parametrize("section", ["historic_impact", "project_international_participation"])
def test_explanation_length(section, nasa_other_project_information_generated_v1_0):
    answers = {**MINIMAL, section: {**FILLED[section], "explanation": "A" * 2000}}
    assert (
        validate_json_schema_for_form(answers, nasa_other_project_information_generated_v1_0) == []
    )
    answers[section]["explanation"] += "A"
    errors = validate_json_schema_for_form(answers, nasa_other_project_information_generated_v1_0)
    assert [(e.type, e.field) for e in errors] == [("maxLength", f"$.{section}.explanation")]

    answers[section]["explanation"] = ""
    errors = validate_json_schema_for_form(answers, nasa_other_project_information_generated_v1_0)
    assert [(e.type, e.field) for e in errors] == [("minLength", f"$.{section}.explanation")]


@pytest.mark.parametrize("year", range(1, 7))
def test_each_year_checks_fiscal_year_and_decimal_precision(
    year, nasa_other_project_information_generated_v1_0
):
    service = {
        **FILLED["civil_service"],
        f"fiscal_year{year}": "2022",
        f"full_time_equivalents{year}": "0.001",
    }
    issues = validate_json_schema_for_form(
        {**MINIMAL, "civil_service": service}, nasa_other_project_information_generated_v1_0
    )
    assert {(e.type, e.field) for e in issues} == {
        ("enum", f"$.civil_service.fiscal_year{year}"),
        ("pattern", f"$.civil_service.full_time_equivalents{year}"),
    }


def test_no_answers_do_not_require_followups(nasa_other_project_information_generated_v1_0):
    answers = {
        **MINIMAL,
        "civil_service": {"answer": False, "fiscal_year2": "2020"},
        "project_international_participation": {"answer": False, "roles": []},
    }
    assert (
        validate_json_schema_for_form(answers, nasa_other_project_information_generated_v1_0) == []
    )
