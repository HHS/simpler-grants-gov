from uuid import uuid4

import pytest

from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from src.services.applications.application_validation import (
    ApplicationAction,
    validate_application_form,
)
from src.validation.validation_constants import ValidationErrorType
from tests.lib.data_factories import setup_application_for_form_validation
from tests.src.form_schema.forms.conftest import validate_required

ASSURANCE = "compliance_assurance"
CONSENT = "sample_irb_consent_form"
PERIOD = {"budget_period": 1, "anticipated_amount": "100.50", "sources": "Workshop fees"}


@pytest.fixture
def answers():
    return {
        "income_anticipated": False,
        "human_stem_cells": False,
        "human_fetal_tissue": {"involved": False},
    }


def test_empty_form(phs_398_cover_page_supplement_generated_v5_0):
    validate_required(
        {},
        ["$.income_anticipated", "$.human_stem_cells", "$.human_fetal_tissue"],
        phs_398_cover_page_supplement_generated_v5_0,
    )


@pytest.mark.parametrize(
    ("values", "missing"),
    [
        ({"human_fetal_tissue": {}}, ["human_fetal_tissue.involved"]),
        (
            {"human_fetal_tissue": {"involved": True}},
            [f"human_fetal_tissue.{ASSURANCE}", f"human_fetal_tissue.{CONSENT}"],
        ),
        ({"income_anticipated": True}, ["periods"]),
        (
            {"income_anticipated": True, "periods": [{}]},
            ["periods[0].budget_period", "periods[0].anticipated_amount", "periods[0].sources"],
        ),
        ({"human_stem_cells": True}, ["registry_numbers"]),
        ({"human_stem_cells": True, "registry_number_unavailable": True}, []),
        ({"vertebrate_animals_used": True}, ["vertebrate_animals"]),
        (
            {"vertebrate_animals_used": True, "vertebrate_animals": {}},
            ["vertebrate_animals.euthanized"],
        ),
        (
            {"vertebrate_animals_used": True, "vertebrate_animals": {"euthanized": True}},
            ["vertebrate_animals.avma_consistent"],
        ),
        (
            {
                "vertebrate_animals_used": True,
                "vertebrate_animals": {"euthanized": True, "avma_consistent": False},
            },
            ["vertebrate_animals.method_and_scientific_justification"],
        ),
        (
            {
                "vertebrate_animals_used": False,
                "vertebrate_animals": {"euthanized": True, "avma_consistent": False},
            },
            [],
        ),
        ({"application_type": "Renewal"}, ["inventions_and_patents"]),
        (
            {"application_type": "Renewal", "inventions_and_patents": {}},
            ["inventions_and_patents.inventions_and_patents"],
        ),
        ({"application_type": "Resubmission"}, []),
        (
            {
                "application_type": "Resubmission",
                "inventions_and_patents": {"inventions_and_patents": True},
            },
            ["inventions_and_patents.previously_reported"],
        ),
        (
            {
                "application_type": "Revision",
                "changes": {"investigator_changed": True, "recipient_changed": True},
            },
            ["changes.former_investigator", "changes.former_organization"],
        ),
        (
            {
                "application_type": "Continuation",
                "changes": {"investigator_changed": True, "former_investigator": {}},
            },
            ["changes.former_investigator.first_name", "changes.former_investigator.last_name"],
        ),
        (
            {
                "application_type": "New",
                "changes": {"investigator_changed": True, "former_investigator": {}},
                "inventions_and_patents": {"inventions_and_patents": True},
            },
            [],
        ),
    ],
)
def test_follow_ups(answers, values, missing, phs_398_cover_page_supplement_generated_v5_0):
    validate_required(
        answers | values,
        [f"$.{path}" for path in missing],
        phs_398_cover_page_supplement_generated_v5_0,
    )


@pytest.mark.parametrize(
    ("field", "limit"),
    [
        ("prefix", 10),
        ("first_name", 35),
        ("middle_name", 25),
        ("last_name", 60),
        ("suffix", 10),
    ],
)
def test_former_investigator_name(
    answers, field, limit, phs_398_cover_page_supplement_generated_v5_0
):
    form = phs_398_cover_page_supplement_generated_v5_0
    name = {"first_name": "Pat", "last_name": "Chen", field: "A" * limit}
    answers.update(
        application_type="Revision",
        changes={"investigator_changed": True, "former_investigator": name},
    )
    assert validate_json_schema_for_form(answers, form) == []
    for value, rule in [("", "minLength"), ("A" * (limit + 1), "maxLength")]:
        name[field] = value
        errors = validate_json_schema_for_form(answers, form)
        assert [(e.type, e.field) for e in errors] == [
            (rule, f"$.changes.former_investigator.{field}")
        ]


@pytest.mark.parametrize(
    ("field", "limit"),
    [("method_and_scientific_justification", 1000), ("former_organization", 60), ("sources", 150)],
)
def test_follow_up_length(answers, field, limit, phs_398_cover_page_supplement_generated_v5_0):
    form = phs_398_cover_page_supplement_generated_v5_0
    animals = {
        "euthanized": True,
        "avma_consistent": False,
        "method_and_scientific_justification": "Study protocol",
    }
    changes = {"recipient_changed": True, "former_organization": "Example University"}
    period = PERIOD.copy()
    answers.update(
        application_type="Revision",
        changes=changes,
        income_anticipated=True,
        periods=[period],
        vertebrate_animals_used=True,
        vertebrate_animals=animals,
    )
    path, group = {
        "method_and_scientific_justification": ("vertebrate_animals", animals),
        "former_organization": ("changes", changes),
        "sources": ("periods[0]", period),
    }[field]
    group[field] = "A" * limit
    assert validate_json_schema_for_form(answers, form) == []
    for value, rule in [("", "minLength"), ("A" * (limit + 1), "maxLength")]:
        group[field] = value
        errors = validate_json_schema_for_form(answers, form)
        assert [(e.type, e.field) for e in errors] == [(rule, f"$.{path}.{field}")]


@pytest.mark.parametrize(
    ("field", "value", "expected"),
    [
        ("budget_period", 0, ["minimum"]),
        ("budget_period", 1, []),
        ("budget_period", 1.5, ["type"]),
        ("budget_period", 10, []),
        ("budget_period", 11, ["maximum"]),
        ("anticipated_amount", "999999999999.99", []),
        ("anticipated_amount", "100.5", ["pattern"]),
        ("anticipated_amount", "-1", ["pattern"]),
        ("anticipated_amount", "1000000000000.00", ["maxLength", "pattern"]),
    ],
)
def test_income_period(
    answers, field, value, expected, phs_398_cover_page_supplement_generated_v5_0
):
    answers.update(income_anticipated=True, periods=[PERIOD | {field: value}])
    errors = validate_json_schema_for_form(answers, phs_398_cover_page_supplement_generated_v5_0)
    assert sorted((e.type, e.field) for e in errors) == [
        (rule, f"$.periods[0].{field}") for rule in expected
    ]


@pytest.mark.parametrize(
    ("field", "value", "expected"),
    [
        ("application_type", "Invalid", ["enum"]),
        ("periods", [], ["minItems"]),
        ("periods", [PERIOD] * 10, []),
        ("periods", [PERIOD] * 11, ["maxItems"]),
        ("registry_numbers", [], ["minItems"]),
        ("registry_numbers", ["0004"] * 200, []),
        ("registry_numbers", ["0004"] * 201, ["maxItems"]),
    ],
)
def test_choice_and_list_limits(
    answers, field, value, expected, phs_398_cover_page_supplement_generated_v5_0
):
    answers.update(
        income_anticipated=field == "periods", human_stem_cells=field == "registry_numbers"
    )
    answers[field] = value
    errors = validate_json_schema_for_form(answers, phs_398_cover_page_supplement_generated_v5_0)
    assert [(e.type, e.field) for e in errors] == [(rule, f"$.{field}") for rule in expected]


@pytest.mark.parametrize(
    ("number", "expected"),
    [
        ("0004", []),
        ("123", ["pattern"]),
        ("A234", ["pattern"]),
        ("12345", ["maxLength", "pattern"]),
    ],
)
def test_registry_number(answers, number, expected, phs_398_cover_page_supplement_generated_v5_0):
    answers.update(human_stem_cells=True, registry_numbers=[number])
    errors = validate_json_schema_for_form(answers, phs_398_cover_page_supplement_generated_v5_0)
    assert sorted((e.type, e.field) for e in errors) == [
        (rule, "$.registry_numbers[0]") for rule in expected
    ]


def test_unavailable_excludes_registry_numbers(
    answers, phs_398_cover_page_supplement_generated_v5_0
):
    form = phs_398_cover_page_supplement_generated_v5_0
    answers.update(
        human_stem_cells=True, registry_numbers=["0004"], registry_number_unavailable=True
    )
    errors = validate_json_schema_for_form(answers, form)
    assert [(e.type, e.field) for e in errors] == [("maxItems", "$.registry_numbers")]
    del answers["registry_numbers"]
    assert validate_json_schema_for_form(answers, form) == []


@pytest.mark.parametrize("field", [ASSURANCE, CONSENT])
def test_uploads(
    answers, field, enable_factory_create, phs_398_cover_page_supplement_generated_v5_0
):
    form = phs_398_cover_page_supplement_generated_v5_0
    files = {ASSURANCE: str(uuid4()), CONSENT: str(uuid4())}
    answers["human_fetal_tissue"] = {"involved": True, **files}
    application_form = setup_application_for_form_validation(
        answers,
        json_schema=form.form_json_schema,
        rule_schema=form.form_rule_schema,
        attachment_ids=list(files.values()),
    )
    assert validate_application_form(application_form, ApplicationAction.MODIFY) == []
    answers["human_fetal_tissue"][field] = str(uuid4())
    application_form.application_response = answers
    errors = validate_application_form(application_form, ApplicationAction.MODIFY)
    assert [(e.type, e.field) for e in errors] == [
        (ValidationErrorType.UNKNOWN_APPLICATION_ATTACHMENT, f"$.human_fetal_tissue.{field}")
    ]
    answers["human_fetal_tissue"][field] = "invalid"
    errors = validate_json_schema_for_form(answers, form)
    assert [(e.type, e.field) for e in errors] == [("format", f"$.human_fetal_tissue.{field}")]
