from copy import deepcopy

import pytest

from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from src.services.applications.application_validation import (
    ApplicationAction,
    validate_application_form,
)
from src.validation.validation_constants import ValidationErrorType
from tests.lib.data_factories import setup_application_for_form_validation
from tests.src.db.models.factories import ApplicationAttachmentFactory

UPLOAD = "00000000-0000-4000-8000-000000000787"
STTR = {
    "appointment_and_minimum_effort_certified": True,
    "small_business_and_institution_work_shares_certified": True,
    "research_partner_uei": "EXAMPLE12345",
}
SBIR = {
    "phase_ii_awards_received": False,
    "principal_investigator_primary_employment": False,
}


@pytest.fixture
def answers(sbir_sttr_information_generated_v3_0):
    return deepcopy(sbir_sttr_information_generated_v3_0.form_json_schema["examples"][0])


@pytest.mark.parametrize(
    ("application", "missing"),
    [
        ({"agency": "Other"}, ["other_agency"]),
        ({"agency": "Other", "other_agency": "Example Agency"}, []),
        ({"agency": "DOE"}, ["agency_topic_subtopic", "commercialization_plan"]),
        ({"agency": "DOE", "agency_topic_subtopic": "T1"}, ["commercialization_plan"]),
        ({"agency": "DOE", "agency_topic_subtopic": "T1", "commercialization_plan": UPLOAD}, []),
        ({"agency": "DOE", "application_type": "Phase IIB"}, ["agency_topic_subtopic"]),
        ({"application_type": "Phase II"}, ["commercialization_plan"]),
        ({"application_type": "Fast-Track"}, ["commercialization_plan"]),
        ({"application_type": "Phase II", "commercialization_plan": UPLOAD}, []),
        ({"application_type": "Direct Phase II"}, []),
    ],
)
def test_agency_and_phase_requirements(
    answers, application, missing, sbir_sttr_information_generated_v3_0
):
    answers["application"].update(application)
    errors = validate_json_schema_for_form(answers, sbir_sttr_information_generated_v3_0)
    assert sorted((e.type, e.field) for e in errors) == [
        ("required", f"$.application.{field}") for field in missing
    ]


@pytest.mark.parametrize(
    ("program", "missing"),
    [
        ({"type": "SBIR"}, sorted(SBIR)),
        ({"type": "STTR"}, sorted(STTR)),
        ({"type": "Both"}, sorted([*SBIR, *STTR])),
        ({"type": "Both", **SBIR, **STTR}, []),
        ({"type": "STTR", **STTR, "phase_ii_awards_received": True}, []),
        ({"type": "SBIR", **SBIR, "phase_ii_awards_received": True}, ["commercialization_history"]),
        (
            {"type": "Both", **SBIR, **STTR, "phase_ii_awards_received": True},
            ["commercialization_history"],
        ),
        (
            {
                "type": "SBIR",
                **SBIR,
                "phase_ii_awards_received": True,
                "commercialization_history": UPLOAD,
            },
            [],
        ),
    ],
)
def test_program_requirements(answers, program, missing, sbir_sttr_information_generated_v3_0):
    answers["program"] = program
    errors = validate_json_schema_for_form(answers, sbir_sttr_information_generated_v3_0)
    assert sorted((e.type, e.field) for e in errors) == [
        ("required", f"$.program.{field}") for field in missing
    ]


@pytest.mark.parametrize(
    ("question", "answer", "follow_up", "value"),
    [
        ("federal_subcontracts", True, "laboratory_or_agency_names", "Example laboratory"),
        ("domestic_research", False, "explanation", UPLOAD),
        ("equivalent_federal_work", True, "agencies", "Example agency"),
    ],
)
def test_project_follow_ups(
    answers, question, answer, follow_up, value, sbir_sttr_information_generated_v3_0
):
    form = sbir_sttr_information_generated_v3_0
    response = answers["project"][question]
    response["answer"] = answer
    errors = validate_json_schema_for_form(answers, form)
    assert [(e.type, e.field) for e in errors] == [
        ("required", f"$.project.{question}.{follow_up}")
    ]
    response[follow_up] = value
    assert validate_json_schema_for_form(answers, form) == []


def test_commercialization_plan_must_belong_to_application(
    answers, enable_factory_create, sbir_sttr_information_generated_v3_0
):
    form = sbir_sttr_information_generated_v3_0
    foreign = ApplicationAttachmentFactory.create()
    answers["application"].update(application_type="Phase II", commercialization_plan=UPLOAD)
    application_form = setup_application_for_form_validation(
        answers,
        json_schema=form.form_json_schema,
        rule_schema=form.form_rule_schema,
        attachment_ids=[UPLOAD],
    )
    assert validate_application_form(application_form, ApplicationAction.MODIFY) == []

    answers["application"]["commercialization_plan"] = str(foreign.application_attachment_id)
    application_form.application_response = answers
    errors = validate_application_form(application_form, ApplicationAction.MODIFY)
    assert [(error.type, error.field) for error in errors] == [
        (ValidationErrorType.UNKNOWN_APPLICATION_ATTACHMENT, "$.application.commercialization_plan")
    ]


@pytest.mark.parametrize(
    ("path", "limit"),
    [
        ("application.other_agency", 20),
        ("application.agency_topic_subtopic", 10),
        ("application.phase_i_letter_of_intent_number", 20),
        ("project.federal_subcontracts.laboratory_or_agency_names", 250),
        ("project.equivalent_federal_work.agencies", 250),
        ("program.research_partner_uei", 12),
    ],
)
def test_follow_up_length(answers, path, limit, sbir_sttr_information_generated_v3_0):
    answers["program"] = {"type": "Both", **SBIR, **STTR}
    answers["application"].update(agency="Other", other_agency="Example Agency")
    answers["project"]["federal_subcontracts"].update(answer=True, laboratory_or_agency_names="Lab")
    answers["project"]["equivalent_federal_work"].update(answer=True, agencies="HHS")
    *parents, field = path.split(".")
    group = answers
    for parent in parents:
        group = group[parent]
    group[field] = "A" * limit
    assert validate_json_schema_for_form(answers, sbir_sttr_information_generated_v3_0) == []
    group[field] += "A"
    errors = validate_json_schema_for_form(answers, sbir_sttr_information_generated_v3_0)
    assert [(e.type, e.field) for e in errors] == [("maxLength", f"$.{path}")]


@pytest.mark.parametrize(
    ("group", "field", "value", "expected"),
    [
        ("application", "agency", "Invalid", ["enum"]),
        ("application", "application_type", "Invalid", ["enum"]),
        ("program", "type", "Invalid", ["enum"]),
        ("program", "research_partner_uei", "EXAMPLE1234", ["minLength"]),
        ("small_business", "sbc_control_id", "A01234567", ["pattern"]),
        ("small_business", "sbc_control_id", "12345678", ["minLength", "pattern"]),
        ("small_business", "sbc_control_id", "1234567890", ["maxLength", "pattern"]),
        ("small_business", "anticipated_personnel", 0, ["minimum"]),
        ("small_business", "anticipated_personnel", 1, []),
        ("small_business", "anticipated_personnel", 2.5, ["type"]),
        ("small_business", "anticipated_personnel", 999, []),
        ("small_business", "anticipated_personnel", 1000, ["maximum"]),
    ],
)
def test_choices_and_limits(
    answers, group, field, value, expected, sbir_sttr_information_generated_v3_0
):
    if field == "research_partner_uei":
        answers["program"] = {"type": "STTR", **STTR}
    answers[group][field] = value
    errors = validate_json_schema_for_form(answers, sbir_sttr_information_generated_v3_0)
    assert sorted((e.type, e.field) for e in errors) == [
        (rule, f"$.{group}.{field}") for rule in expected
    ]


@pytest.mark.parametrize(
    ("group", "field"),
    [
        ("application", "commercialization_plan"),
        ("program", "commercialization_history"),
        ("project.domestic_research", "explanation"),
    ],
)
def test_each_upload_slot_requires_a_file_id(
    group, field, answers, sbir_sttr_information_generated_v3_0
):
    parent = (
        answers["project"]["domestic_research"]
        if group == "project.domestic_research"
        else answers[group]
    )
    parent[field] = "not-a-file-id"
    errors = validate_json_schema_for_form(answers, sbir_sttr_information_generated_v3_0)
    assert [(error.type, error.field) for error in errors] == [("format", f"$.{group}.{field}")]
