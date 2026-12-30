from uuid import uuid4

import pytest

from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from src.services.applications.application_validation import (
    ApplicationAction,
    validate_application_form,
)
from src.validation.validation_constants import ValidationErrorType
from tests.lib.data_factories import setup_application_for_form_validation
from tests.src.db.models.factories import ApplicationAttachmentFactory
from tests.src.form_schema.forms.conftest import validate_required

DIRECT = "direct_costs_less_consortium_fand_a"
COST = {"type": "On site", "funds_requested": "100.00"}


def _errors(data, form):
    return [(e.type, e.field) for e in validate_json_schema_for_form(data, form)]


def test_required_fields(phs_398_modular_budget_generated_v1_2):
    validate_required({}, ["$.periods"], phs_398_modular_budget_generated_v1_2)
    validate_required(
        {"periods": [{}]}, ["$.periods[0]." + DIRECT], phs_398_modular_budget_generated_v1_2
    )


@pytest.mark.parametrize(
    "count, expected", [(0, "minItems"), (1, None), (5, None), (6, "maxItems")]
)
def test_period_count(count, expected, phs_398_modular_budget_generated_v1_2):
    errors = _errors({"periods": [{DIRECT: "0.00"}] * count}, phs_398_modular_budget_generated_v1_2)
    assert errors == ([(expected, "$.periods")] if expected else [])


@pytest.mark.parametrize("amount", [f"{i * 25000}.00" for i in range(11)])
def test_all_module_amounts(amount, phs_398_modular_budget_generated_v1_2):
    assert _errors({"periods": [{DIRECT: amount}]}, phs_398_modular_budget_generated_v1_2) == []


@pytest.mark.parametrize(
    ("field", "value", "issue"),
    [
        (DIRECT, "27500.00", "enum"),
        ("start_date", "2027-02-29", "format"),
        ("end_date", "2027-13-01", "format"),
        ("agreement_date", "May", "format"),
        ("cognizant_agency", "a" * 181, "maxLength"),
        ("consortium_fand_a", "-12.00", "pattern"),
        ("indirect_costs", [COST] * 5, "maxItems"),
    ],
)
def test_invalid_period(field, value, issue, phs_398_modular_budget_generated_v1_2):
    period = {DIRECT: "25000.00", field: value}
    assert (issue, "$.periods[0]." + field) in _errors(
        {"periods": [period]}, phs_398_modular_budget_generated_v1_2
    )


@pytest.mark.parametrize(
    ("field", "value", "issue"),
    [
        ("rate", "1000", "pattern"),
        ("rate", "0.001", "pattern"),
        ("type", " ", "pattern"),
        ("type", "a" * 65, "maxLength"),
        ("base", "1.234", "pattern"),
        ("funds_requested", "1234567890123.00", "maxLength"),
    ],
)
def test_invalid_fourth_cost(field, value, issue, phs_398_modular_budget_generated_v1_2):
    rows = [COST] * 3 + [{**COST, field: value}]
    errors = _errors(
        {"periods": [{DIRECT: "0.00", "indirect_costs": rows}]},
        phs_398_modular_budget_generated_v1_2,
    )
    assert (issue, "$.periods[0].indirect_costs[3]." + field) in errors


@pytest.mark.parametrize("field", list(COST))
def test_partial_cost(field, phs_398_modular_budget_generated_v1_2):
    row = COST.copy()
    del row[field]
    validate_required(
        {"periods": [{DIRECT: "25000.00", "indirect_costs": [row]}]},
        ["$.periods[0].indirect_costs[0]." + field],
        phs_398_modular_budget_generated_v1_2,
    )


@pytest.mark.parametrize("file", ["personnel", "consortium", "additional_narrative"])
def test_invalid_filename_instead_of_upload(file, phs_398_modular_budget_generated_v1_2):
    data = {"periods": [{DIRECT: "25000.00"}], "justifications": {file: "test.pdf"}}
    assert _errors(data, phs_398_modular_budget_generated_v1_2) == [
        ("format", "$.justifications." + file)
    ]


@pytest.mark.parametrize(
    "field",
    ["direct_costs_less_consortium_fand_a", "consortium_fand_a", "direct", "indirect", "total"],
)
@pytest.mark.parametrize(
    ("value", "issue"), [("12345678901234.00", "maxLength"), ("0.001", "pattern")]
)
def test_total_limit(field, value, issue, phs_398_modular_budget_generated_v1_2):
    data = {"periods": [{DIRECT: "0.00"}], "totals": {field: value}}
    assert (issue, "$.totals." + field) in _errors(data, phs_398_modular_budget_generated_v1_2)


def test_four_indirect_costs(phs_398_modular_budget_generated_v1_2):
    data = {"periods": [{DIRECT: "25000.00", "indirect_costs": [COST] * 4}]}
    assert _errors(data, phs_398_modular_budget_generated_v1_2) == []


@pytest.mark.parametrize("field", ["personnel", "consortium", "additional_narrative"])
def test_justification_belongs_to_application(
    field, enable_factory_create, phs_398_modular_budget_generated_v1_2
):
    form = phs_398_modular_budget_generated_v1_2
    upload = str(uuid4())
    answers = {"periods": [{DIRECT: "25000.00"}], "justifications": {field: upload}}

    application_form = setup_application_for_form_validation(
        answers,
        json_schema=form.form_json_schema,
        rule_schema=form.form_rule_schema,
        attachment_ids=[upload],
    )
    assert validate_application_form(application_form, ApplicationAction.MODIFY) == []

    foreign = ApplicationAttachmentFactory.create()
    answers["justifications"][field] = str(foreign.application_attachment_id)
    application_form.application_response = answers
    errors = validate_application_form(application_form, ApplicationAction.MODIFY)
    assert [(error.type, error.field) for error in errors] == [
        (ValidationErrorType.UNKNOWN_APPLICATION_ATTACHMENT, f"$.justifications.{field}")
    ]
