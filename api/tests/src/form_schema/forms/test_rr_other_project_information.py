import copy
import uuid

import pytest

from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from src.services.applications.application_validation import (
    ApplicationAction,
    validate_application_form,
)
from src.validation.validation_constants import ValidationErrorType
from tests.lib.data_factories import setup_application_for_form_validation
from tests.src.db.models.factories import ApplicationAttachmentFactory

REQUIRED = {
    "human_subjects": {"involved": False},
    "vertebrate_animals": {"used": False},
    "proprietary_information_included": False,
    "environmental_impact": {"answer": False},
    "historic_site": {"answer": False},
    "international_activities": {"answer": False},
}


def test_six_negative_answers_are_valid(rr_other_project_information_generated_v1_4):
    form = rr_other_project_information_generated_v1_4
    assert validate_json_schema_for_form(REQUIRED, form) == []
    errors = validate_json_schema_for_form({}, form)
    assert {error.field for error in errors} == {f"$.{field}" for field in REQUIRED}


@pytest.mark.parametrize(
    ("numbers", "expected"),
    [
        (list("12345678"), set()),
        ([], {"minItems"}),
        (["9"], {"enum"}),
        (["E1"], {"enum"}),
        (["1", "1"], {"uniqueItems"}),
        (list("123456781"), {"maxItems", "uniqueItems"}),
    ],
)
def test_exemption_numbers(numbers, expected, rr_other_project_information_generated_v1_4):
    answers = {
        **REQUIRED,
        "human_subjects": {"involved": True, "exempt": True, "exemption_numbers": numbers},
    }
    errors = validate_json_schema_for_form(answers, rr_other_project_information_generated_v1_4)
    assert {error.type for error in errors} == expected


@pytest.mark.parametrize(("count", "valid"), [(100, True), (101, False)])
def test_other_attachment_limit(count, valid, rr_other_project_information_generated_v1_4):
    files = [f"00000000-0000-4000-8000-{index:012d}" for index in range(count)]
    answers = {**REQUIRED, "other_attachments": files}
    assert (
        validate_json_schema_for_form(answers, rr_other_project_information_generated_v1_4) == []
    ) is valid


def test_other_attachment_must_belong_to_application(
    enable_factory_create, rr_other_project_information_generated_v1_4
):
    form = rr_other_project_information_generated_v1_4
    owned_id = str(uuid.uuid4())
    foreign = ApplicationAttachmentFactory.create()
    application_form = setup_application_for_form_validation(
        {**REQUIRED, "other_attachments": [owned_id]},
        json_schema=form.form_json_schema,
        rule_schema=form.form_rule_schema,
        attachment_ids=[owned_id],
    )
    assert validate_application_form(application_form, ApplicationAction.MODIFY) == []

    application_form.application_response = {
        **REQUIRED,
        "other_attachments": [str(foreign.application_attachment_id)],
    }
    errors = validate_application_form(application_form, ApplicationAction.MODIFY)
    assert [(error.type, error.field) for error in errors] == [
        (ValidationErrorType.UNKNOWN_APPLICATION_ATTACHMENT, "$.other_attachments[0]")
    ]


@pytest.mark.parametrize(
    ("group", "active", "required_fields"),
    [
        ("human_subjects", {"involved": True}, {"exempt"}),
        ("human_subjects", {"involved": True, "exempt": True}, {"exemption_numbers"}),
        ("human_subjects", {"involved": True, "exempt": False}, {"irb_pending"}),
        (
            "human_subjects",
            {"involved": True, "exempt": False, "irb_pending": False},
            {"irb_approval_date"},
        ),
        ("vertebrate_animals", {"used": True}, {"iacuc_pending"}),
        (
            "vertebrate_animals",
            {"used": True, "iacuc_pending": False},
            {"iacuc_approval_date", "assurance_number"},
        ),
        ("environmental_impact", {"answer": True}, {"explanation"}),
        (
            "environmental_impact",
            {
                "answer": True,
                "explanation": "Sampling",
                "assessment_or_exemption": {"answer": True},
            },
            {"assessment_or_exemption.explanation"},
        ),
        ("historic_site", {"answer": True}, {"explanation"}),
        ("international_activities", {"answer": True}, {"countries"}),
    ],
)
def test_required_follow_ups(
    group, active, required_fields, rr_other_project_information_generated_v1_4
):
    errors = validate_json_schema_for_form(
        {**REQUIRED, group: active}, rr_other_project_information_generated_v1_4
    )
    assert {(e.type, e.field) for e in errors} == {
        ("required", f"$.{group}.{field}") for field in required_fields
    }


@pytest.mark.parametrize(
    "human_subjects",
    [
        {"involved": False, "exempt": True},
        {"involved": False, "exempt": False, "irb_pending": False},
        {"involved": True, "exempt": True, "exemption_numbers": ["2"], "irb_pending": False},
        {"involved": True, "exempt": False, "irb_pending": True},
    ],
)
def test_inactive_follow_ups_do_not_require_answers(
    human_subjects, rr_other_project_information_generated_v1_4
):
    answers = {
        **REQUIRED,
        "human_subjects": human_subjects,
        "vertebrate_animals": {"used": False, "iacuc_pending": False},
        "environmental_impact": {"answer": False, "assessment_or_exemption": {"answer": True}},
    }
    assert validate_json_schema_for_form(answers, rr_other_project_information_generated_v1_4) == []


@pytest.mark.parametrize(
    ("field", "limit"),
    [
        ("human_subjects.assurance_number", 10),
        ("vertebrate_animals.assurance_number", 9),
        ("environmental_impact.explanation", 55),
        ("environmental_impact.assessment_or_exemption.explanation", 55),
        ("historic_site.explanation", 55),
        ("international_activities.countries", 55),
        ("international_activities.explanation", 55),
    ],
)
def test_follow_up_length(field, limit, rr_other_project_information_generated_v1_4):
    form = rr_other_project_information_generated_v1_4
    answers = copy.deepcopy(form.form_json_schema["examples"][-1])
    *parents, name = field.split(".")
    group = answers
    for parent in parents:
        group = group[parent]
    group[name] = "A" * limit
    assert validate_json_schema_for_form(answers, form) == []
    for value, expected in [("", "minLength"), ("A" * (limit + 1), "maxLength")]:
        group[name] = value
        errors = validate_json_schema_for_form(answers, form)
        assert [(e.type, e.field) for e in errors] == [(expected, f"$.{field}")]


@pytest.mark.parametrize(
    ("section", "review"), [("human_subjects", "irb"), ("vertebrate_animals", "iacuc")]
)
def test_approval_date_format(section, review, rr_other_project_information_generated_v1_4):
    form = rr_other_project_information_generated_v1_4
    answers = copy.deepcopy(form.form_json_schema["examples"][-1])
    answers[section][f"{review}_approval_date"] = "2026-02-30"
    errors = validate_json_schema_for_form(answers, form)
    assert [(e.type, e.field) for e in errors] == [
        ("format", f"$.{section}.{review}_approval_date")
    ]


@pytest.mark.parametrize(
    "field",
    [
        "project_summary_abstract",
        "project_narrative",
        "bibliography_references_cited",
        "facilities_other_resources",
        "equipment",
        "other_attachments",
    ],
)
def test_each_upload_slot_requires_a_file_id(field, rr_other_project_information_generated_v1_4):
    form = rr_other_project_information_generated_v1_4
    repeated = field == "other_attachments"
    file_id = str(uuid.uuid4())
    answers = {**REQUIRED, field: [file_id] if repeated else file_id}
    assert validate_json_schema_for_form(answers, form) == []

    answers[field] = ["not-a-file-id"] if repeated else "not-a-file-id"
    errors = validate_json_schema_for_form(answers, form)
    path = f"$.{field}[0]" if repeated else f"$.{field}"
    assert [(error.type, error.field) for error in errors] == [("format", path)]
