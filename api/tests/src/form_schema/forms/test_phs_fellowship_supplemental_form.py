from copy import deepcopy

import pytest

from src.form_schema.forms import RROtherProjectInformationGenerated_v1_4, SF424RRGenerated_v5_0
from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from src.services.applications.application_validation import (
    ApplicationAction,
    validate_application_form,
)
from src.validation.validation_constants import ValidationErrorType
from tests.src.db.models.factories import (
    ApplicationAttachmentFactory,
    ApplicationFactory,
    ApplicationFormFactory,
    CompetitionFormFactory,
)
from tests.src.form_schema.forms.conftest import validate_required

UPLOAD = "00000000-0000-4000-8000-000000000836"
SUPPORT = {"level": "Predoctoral", "support_type": "Individual"}
SUPPLEMENT = {
    "amount": "100.00",
    "number_of_months": "1.15",
    "type": "Salary",
    "source": "University",
}


@pytest.fixture
def form(phs_fellowship_generated_v8_0):
    return phs_fellowship_generated_v8_0


@pytest.fixture
def answers(form):
    return deepcopy(
        next(example for example in form.form_json_schema["examples"] if "appendix" not in example)
    )


def test_required_answers(form, answers):
    assert validate_json_schema_for_form(answers, form) == []
    validate_required({}, [f"$.{field}" for field in answers], form)


@pytest.mark.parametrize(
    ("updates", "missing"),
    [
        ({"application_type": "Resubmission"}, ["introduction_to_application"]),
        ({"application_type": "Revision"}, ["introduction_to_application"]),
        ({"application_type": "Renewal"}, ["progress_report_publication_list"]),
        ({"vertebrate_animals_used": True}, ["are_animals_euthanized", "vertebrate_animals"]),
        (
            {
                "vertebrate_animals_used": True,
                "vertebrate_animals": UPLOAD,
                "are_animals_euthanized": True,
            },
            ["avma_consistent"],
        ),
        (
            {
                "vertebrate_animals_used": True,
                "vertebrate_animals": UPLOAD,
                "are_animals_euthanized": True,
                "avma_consistent": False,
            },
            ["euthanasia_method_description"],
        ),
        ({"are_animals_euthanized": True, "avma_consistent": False}, []),
        ({"human_stem_cells": True}, ["registry_numbers"]),
        ({"human_stem_cells": True, "registry_number_unavailable": True}, []),
        ({"degree_type": "OTH: Other"}, ["other_degree_type_text", "degree_date"]),
        ({"degree_date": "05/2028"}, ["degree_type"]),
        ({"has_nrsa_support": True}, ["prior_support_records"]),
        (
            {"has_nrsa_support": True, "prior_support_records": [SUPPORT, {}]},
            ["prior_support_records[1].level", "prior_support_records[1].support_type"],
        ),
        ({"concurrent_support": True}, ["concurrent_support_description"]),
        ({"is_us_citizen_or_national": False}, ["non_us_citizenship_status"]),
        ({"tuition": {}}, ["tuition.requested"]),
        ({"childcare": {}}, ["childcare.requested"]),
        (
            {"institutional_base_salary": {"amount": "100"}},
            [
                "institutional_base_salary.academic_period",
                "institutional_base_salary.number_of_months",
            ],
        ),
        (
            {"federal_stipend_requested": {"number_of_months": "1.15"}},
            ["federal_stipend_requested.amount"],
        ),
        (
            {"supplementation_from_other_sources": {"amount": "100", "number_of_months": "1.15"}},
            [
                "supplementation_from_other_sources.type",
                "supplementation_from_other_sources.source",
            ],
        ),
    ],
)
def test_follow_ups(form, answers, updates, missing):
    validate_required({**answers, **updates}, [f"$.{field}" for field in missing], form)


@pytest.mark.parametrize(
    ("updates", "path"),
    [
        ({"application_type": "Invalid"}, "application_type"),
        ({"degree_type": "Invalid", "degree_date": "05/2028"}, "degree_type"),
        ({"field_of_training": "Invalid"}, "field_of_training"),
        (
            {"is_us_citizen_or_national": False, "non_us_citizenship_status": "Invalid"},
            "non_us_citizenship_status",
        ),
        ({"tuition": {"requested": "Yes"}}, "tuition.requested"),
        ({"childcare": {"requested": "Yes"}}, "childcare.requested"),
        (
            {"has_nrsa_support": True, "prior_support_records": [{**SUPPORT, "level": "Invalid"}]},
            "prior_support_records[0].level",
        ),
        (
            {
                "has_nrsa_support": True,
                "prior_support_records": [{**SUPPORT, "support_type": "Invalid"}],
            },
            "prior_support_records[0].support_type",
        ),
        (
            {
                "institutional_base_salary": {
                    "amount": "1",
                    "academic_period": "Invalid",
                    "number_of_months": "1",
                }
            },
            "institutional_base_salary.academic_period",
        ),
    ],
)
def test_invalid_choices(form, answers, updates, path):
    errors = validate_json_schema_for_form({**answers, **updates}, form)
    assert [(error.type, error.field) for error in errors] == [("enum", f"$.{path}")]


@pytest.mark.parametrize(
    ("field", "limit", "minimum", "updates"),
    [
        (
            "euthanasia_method_description",
            1000,
            1,
            {
                "vertebrate_animals_used": True,
                "vertebrate_animals": UPLOAD,
                "are_animals_euthanized": True,
                "avma_consistent": False,
            },
        ),
        ("alternate_phone_number", 25, 1, {}),
        ("other_degree_type_text", 10, 1, {"degree_type": "OTH: Other", "degree_date": "05/2028"}),
        ("former_institution", 60, 0, {"change_of_institution": True}),
        (
            "prior_support_records[0].grant_number",
            19,
            0,
            {"has_nrsa_support": True, "prior_support_records": [SUPPORT]},
        ),
        (
            "supplementation_from_other_sources.type",
            30,
            1,
            {"supplementation_from_other_sources": SUPPLEMENT},
        ),
        (
            "supplementation_from_other_sources.source",
            50,
            1,
            {"supplementation_from_other_sources": SUPPLEMENT},
        ),
    ],
)
def test_text_limits(form, answers, field, limit, minimum, updates):
    answers.update(deepcopy(updates))
    group = answers
    if field.startswith("prior_support_records"):
        group = answers["prior_support_records"][0]
    elif field.startswith("supplementation_from_other_sources"):
        group = answers["supplementation_from_other_sources"]
    key = field.split(".")[-1]
    for size, expected in [
        (0, ["minLength"] if minimum else []),
        (limit, []),
        (limit + 1, ["maxLength"]),
    ]:
        group[key] = "A" * size
        errors = validate_json_schema_for_form(answers, form)
        assert [(e.type, e.field) for e in errors] == [(rule, f"$.{field}") for rule in expected]


@pytest.mark.parametrize(
    ("field", "item", "limit", "updates"),
    [
        ("registry_numbers", "0004", 20, {"human_stem_cells": True}),
        ("prior_support_records", SUPPORT, 4, {"has_nrsa_support": True}),
        ("appendix", UPLOAD, 10, {}),
    ],
)
def test_list_limits(form, answers, field, item, limit, updates):
    answers.update(updates)
    for count, expected in [
        (0, [] if field == "appendix" else ["minItems"]),
        (limit, []),
        (limit + 1, ["maxItems"]),
    ]:
        answers[field] = [item] * count
        errors = validate_json_schema_for_form(answers, form)
        assert [(e.type, e.field) for e in errors] == [(rule, f"$.{field}") for rule in expected]


@pytest.mark.parametrize(
    ("value", "unavailable", "expected"),
    [
        ("0004", False, []),
        ("12", False, ["pattern"]),
        ("00000", False, ["maxLength", "pattern"]),
        ("0004", True, ["maxItems"]),
    ],
)
def test_registry_numbers(form, answers, value, unavailable, expected):
    answers.update(
        human_stem_cells=True,
        registry_numbers=["0123", value],
        registry_number_unavailable=unavailable,
    )
    errors = validate_json_schema_for_form(answers, form)
    path = "$.registry_numbers" if unavailable else "$.registry_numbers[1]"
    assert sorted((e.type, e.field) for e in errors) == [(rule, path) for rule in expected]


@pytest.mark.parametrize(
    ("date", "expected"),
    [
        ("05/2028", []),
        ("13/2028", ["pattern"]),
        ("5/2028", ["minLength", "pattern"]),
        ("05/20280", ["maxLength", "pattern"]),
    ],
)
def test_degree_date(form, answers, date, expected):
    answers.update(degree_type="MA: Master of Arts", degree_date=date)
    errors = validate_json_schema_for_form(answers, form)
    assert sorted((e.type, e.field) for e in errors) == [
        (rule, "$.degree_date") for rule in expected
    ]


@pytest.mark.parametrize("field", ["start_date", "end_date"])
def test_support_date_in_second_row(form, answers, field):
    answers.update(
        has_nrsa_support=True, prior_support_records=[SUPPORT, {**SUPPORT, field: "2027-02-29"}]
    )
    errors = validate_json_schema_for_form(answers, form)
    assert [(e.type, e.field) for e in errors] == [
        ("format", f"$.prior_support_records[1].{field}")
    ]


@pytest.mark.parametrize("group", ["tuition", "childcare"])
@pytest.mark.parametrize("field", [*(f"year{i}" for i in range(1, 7)), "total"])
def test_budget_amounts(form, answers, group, field):
    limit = 13 if field == "total" else 12
    for amount, expected in [
        ("9" * limit + ".99", []),
        ("0.001", ["pattern"]),
        ("9" * (limit + 1) + ".99", ["maxLength", "pattern"]),
    ]:
        answers[group] = {"requested": "Funds Requested", field: amount}
        errors = validate_json_schema_for_form(answers, form)
        assert sorted((e.type, e.field) for e in errors) == [
            (rule, f"$.{group}.{field}") for rule in expected
        ]


@pytest.mark.parametrize(
    ("group", "limit", "other"),
    [
        ("institutional_base_salary", 24, {"academic_period": "9-month"}),
        ("federal_stipend_requested", 12, {}),
        ("supplementation_from_other_sources", 12, {"type": "Salary", "source": "University"}),
    ],
)
def test_salary_and_stipend(form, answers, group, limit, other):
    for months in ("0", "1.15", f"{limit}.00", "-1", "1.111", f"{limit}.01"):
        answers[group] = {**other, "amount": "999999999999.99", "number_of_months": months}
        errors = validate_json_schema_for_form(answers, form)
        expected = (
            []
            if months in ("0", "1.15", f"{limit}.00")
            else [("pattern", f"$.{group}.number_of_months")]
        )
        assert [(e.type, e.field) for e in errors] == expected
    answers[group].update(amount="1000000000000.00", number_of_months="1")
    errors = validate_json_schema_for_form(answers, form)
    assert sorted((e.type, e.field) for e in errors) == [
        (rule, f"$.{group}.amount") for rule in ("maxLength", "pattern")
    ]


@pytest.mark.parametrize(
    "field",
    [
        "introduction_to_application",
        "goals",
        "training_activities",
        "research_project_aims",
        "research_project_strategy",
        "progress_report_publication_list",
        "responsible_conduct_of_research",
        "sponsors_commitment",
        "letters_of_support",
        "candidates_contribution",
        "vertebrate_animals",
        "select_agent_research",
        "resource_sharing_plans",
        "other_plans",
        "key_biological_and_or_chemical_resources",
        "concurrent_support_description",
        "appendix",
    ],
)
def test_file_ids(form, answers, field):
    answers[field] = [UPLOAD] if field == "appendix" else UPLOAD
    assert validate_json_schema_for_form(answers, form) == []
    answers[field] = ["invalid"] if field == "appendix" else "invalid"
    errors = validate_json_schema_for_form(answers, form)
    path = "$.appendix[0]" if field == "appendix" else f"$.{field}"
    assert [(e.type, e.field) for e in errors] == [("format", path)]


def test_prefill_totals_and_attachment_ownership(
    enable_factory_create, seed_form_registry, form, answers
):
    application = ApplicationFactory.create()

    def add_form(source, data):
        link = CompetitionFormFactory.create(
            competition=application.competition, form=source, is_required=True
        )
        return ApplicationFormFactory.create(
            application=application, competition_form=link, application_response=data
        )

    add_form(SF424RRGenerated_v5_0, {"application": {"application_type": "New"}})
    add_form(RROtherProjectInformationGenerated_v1_4, {"vertebrate_animals": {"used": False}})
    answers.pop("vertebrate_animals_used")
    for field in (
        "goals",
        "training_activities",
        "research_project_aims",
        "research_project_strategy",
        "responsible_conduct_of_research",
    ):
        answers[field] = str(
            ApplicationAttachmentFactory.create(application=application).application_attachment_id
        )
    answers.update(
        tuition={"requested": "Funds Requested", "year1": "1.15", "year4": "2.10"},
        childcare={"requested": "Funds Requested", "year3": "5.25"},
    )
    fellowship = add_form(form, answers)
    assert validate_application_form(fellowship, ApplicationAction.MODIFY) == []
    saved = fellowship.application_response
    assert saved["application_type"] == "New"
    assert saved["vertebrate_animals_used"] is False
    assert saved["tuition"]["total"] == "3.25"
    assert saved["childcare"]["total"] == "5.25"
    foreign = str(ApplicationAttachmentFactory.create().application_attachment_id)
    saved["goals"] = foreign
    saved["letters_of_support"] = foreign
    saved["appendix"] = [foreign]
    errors = validate_application_form(fellowship, ApplicationAction.MODIFY)
    assert sorted((e.type, e.field) for e in errors) == [
        (ValidationErrorType.UNKNOWN_APPLICATION_ATTACHMENT, "$.appendix[0]"),
        (ValidationErrorType.UNKNOWN_APPLICATION_ATTACHMENT, "$.goals"),
        (ValidationErrorType.UNKNOWN_APPLICATION_ATTACHMENT, "$.letters_of_support"),
    ]
