import pytest

from src.form_schema.forms.nasa_other_project_information_generated import FORM, FORM_JSON_SCHEMA
from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from src.services.applications.application_validation import (
    ApplicationAction,
    validate_application_form,
)
from src.validation.validation_constants import ValidationErrorType
from tests.lib.data_factories import setup_application_for_form_validation

FILLED, MINIMAL = FORM_JSON_SCHEMA["examples"]


@pytest.mark.parametrize("answers", [FILLED, MINIMAL], ids=["filled", "no-optional-answers"])
def test_nasa_other_project_information_examples(answers):
    assert validate_json_schema_for_form(answers, FORM) == []


def test_empty_form_requires_all_three_questions():
    issues = validate_json_schema_for_form({}, FORM)
    assert {(issue.type, issue.field) for issue in issues} == {
        ("required", "$.civil_service"),
        ("required", "$.historic_impact"),
        ("required", "$.international_participation"),
    }


@pytest.mark.parametrize(
    ("section", "answers", "missing_fields"),
    [
        (
            "civil_service",
            {"personnel_participate": True},
            {"fiscal_year1", "full_time_equivalents1"},
        ),
        (
            "historic_impact",
            {"could_affect_historic_sites_or_objects": True},
            {"explanation"},
        ),
        (
            "international_participation",
            {"has_international_participation": True, "facility": True},
            {"explanation"},
        ),
    ],
)
def test_yes_requires_followup(section, answers, missing_fields):
    issues = validate_json_schema_for_form({**MINIMAL, section: answers}, FORM)
    assert {(issue.type, issue.field) for issue in issues} == {
        ("required", f"$.{section}.{field}") for field in missing_fields
    }


def test_international_participation_requires_a_selected_role():
    answers = {
        **MINIMAL,
        "international_participation": {
            "has_international_participation": True,
            "explanation": "Partner will supply a facility.",
            "facility": False,
        },
    }
    issues = validate_json_schema_for_form(answers, FORM)
    assert [(issue.type, issue.field) for issue in issues] == [
        ("anyOf", "$.international_participation")
    ]


@pytest.mark.parametrize(
    ("field", "invalid_value", "error_path"),
    [
        ("program_specific_data", "not-a-file-id", "$.program_specific_data"),
        ("appendices", ["not-a-file-id"], "$.appendices[0]"),
        ("endorsement_letters", ["not-a-file-id"], "$.endorsement_letters[0]"),
        ("irb_and_acuc_letters", ["not-a-file-id"], "$.irb_and_acuc_letters[0]"),
    ],
)
def test_each_upload_slot_requires_a_file_id(field, invalid_value, error_path):
    issues = validate_json_schema_for_form({**MINIMAL, field: invalid_value}, FORM)
    assert [(issue.type, issue.field) for issue in issues] == [("format", error_path)]


@pytest.mark.parametrize("belongs_to_application", [True, False])
def test_program_specific_data_attachment_must_belong_to_application(
    belongs_to_application, enable_factory_create
):
    attachment_id = FILLED["program_specific_data"]
    application_form = setup_application_for_form_validation(
        {**MINIMAL, "program_specific_data": attachment_id},
        json_schema=FORM.form_json_schema,
        rule_schema=FORM.form_rule_schema,
        attachment_ids=[attachment_id] if belongs_to_application else [],
    )
    errors = validate_application_form(application_form, ApplicationAction.MODIFY)
    assert [(error.type, error.field) for error in errors] == (
        []
        if belongs_to_application
        else [(ValidationErrorType.UNKNOWN_APPLICATION_ATTACHMENT, "$.program_specific_data")]
    )
