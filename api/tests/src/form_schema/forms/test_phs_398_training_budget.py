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

PERIOD = {"start_date": "2027-07-01", "end_date": "2028-06-30"}
COST = {"type": "On site", "funds_requested": "100.00"}


@pytest.fixture
def answers():
    return {
        "organization": {"uei": "AB12CD34EF56"},
        "periods": [PERIOD.copy()],
        "budget_type": "Project",
        "justification": str(uuid4()),
    }


def _errors(data, form):
    return [(e.type, e.field) for e in validate_json_schema_for_form(data, form)]


def test_empty_form(phs_398_training_budget_generated_v2_0):
    validate_required(
        {},
        ["$.organization", "$.budget_type", "$.periods", "$.justification"],
        phs_398_training_budget_generated_v2_0,
    )


@pytest.mark.parametrize(
    ("value", "issue"), [("12345678901234.00", "maxLength"), ("0.001", "pattern")]
)
def test_total_limit(value, issue, answers, phs_398_training_budget_generated_v2_0):
    answers["totals"] = {"total": value}
    assert (issue, "$.totals.total") in _errors(answers, phs_398_training_budget_generated_v2_0)


@pytest.mark.parametrize(
    ("field", "value", "issue"),
    [
        ("budget_type", "Other", "enum"),
        ("periods", [], "minItems"),
        ("periods", [PERIOD] * 6, "maxItems"),
        ("justification", "test.pdf", "format"),
    ],
)
def test_invalid_answer(field, value, issue, answers, phs_398_training_budget_generated_v2_0):
    answers[field] = value
    assert (issue, "$." + field) in _errors(answers, phs_398_training_budget_generated_v2_0)


def test_five_periods_on_a_subaward(answers, phs_398_training_budget_generated_v2_0):
    answers.update(budget_type="Subaward/Consortium", periods=[PERIOD] * 5)
    assert _errors(answers, phs_398_training_budget_generated_v2_0) == [
        ("required", "$.organization.subaward_uei")
    ]
    answers["organization"]["subaward_uei"] = "XY12ZZ34AB56"
    assert _errors(answers, phs_398_training_budget_generated_v2_0) == []


@pytest.mark.parametrize(
    ("field", "size", "issue"),
    [
        ("uei", 11, "minLength"),
        ("uei", 13, "maxLength"),
        ("subaward_uei", 11, "minLength"),
        ("subaward_uei", 13, "maxLength"),
        *((field, 61, "maxLength") for field in ["name", "cover_name", "subaward_name"]),
        *((field, 0, "minLength") for field in ["name", "cover_name", "subaward_name"]),
    ],
)
def test_organization_limits(field, size, issue, answers, phs_398_training_budget_generated_v2_0):
    answers["organization"][field] = "A" * size
    assert (issue, "$.organization." + field) in _errors(
        answers, phs_398_training_budget_generated_v2_0
    )


@pytest.mark.parametrize("date", ["start_date", "end_date"])
def test_period_dates(date, answers, phs_398_training_budget_generated_v2_0):
    del answers["periods"][0][date]
    validate_required(answers, ["$.periods[0]." + date], phs_398_training_budget_generated_v2_0)
    answers["periods"][0][date] = "2027-02-29"
    assert ("format", "$.periods[0]." + date) in _errors(
        answers, phs_398_training_budget_generated_v2_0
    )


@pytest.mark.parametrize("slot", ["indirect_cost1", "indirect_cost2"])
@pytest.mark.parametrize(
    ("field", "value", "issue"),
    [
        ("rate", "1000", "pattern"),
        ("rate", "1.001", "pattern"),
        ("type", "a" * 65, "maxLength"),
        ("type", " ", "pattern"),
        ("base", "-1.00", "pattern"),
        ("funds_requested", "1000000000000.00", "maxLength"),
        ("type", None, "required"),
        ("funds_requested", None, "required"),
    ],
)
def test_indirect_cost(slot, field, value, issue, answers, phs_398_training_budget_generated_v2_0):
    row = COST.copy()
    if value is None:
        del row[field]
    else:
        row[field] = value
    answers["periods"][0][slot] = row
    assert (issue, f"$.periods[0].{slot}.{field}") in _errors(
        answers, phs_398_training_budget_generated_v2_0
    )


@pytest.mark.parametrize(
    "group",
    [
        "undergraduate",
        "predoc_single_degree",
        "predoc_dual_degree",
        "postdoc_degree",
        "postdoc_non_degree",
        "other",
    ],
)
@pytest.mark.parametrize(
    ("field", "value", "issue"),
    [
        ("full_time", 1000, "maximum"),
        ("short_term", -1, "minimum"),
        ("stipends", "1234567890123.00", "maxLength"),
        ("tuition_and_fees", "0.005", "pattern"),
    ],
)
def test_trainee_limits(
    group, field, value, issue, answers, phs_398_training_budget_generated_v2_0
):
    answers["periods"][0][group] = {field: value}
    assert (issue, f"$.periods[0].{group}.{field}") in _errors(
        answers, phs_398_training_budget_generated_v2_0
    )


@pytest.mark.parametrize("field", ["first_year_sophomore", "junior_senior"])
@pytest.mark.parametrize(
    ("count", "error"), [(-1, "minimum"), (0, None), (999, None), (1000, "maximum")]
)
def test_undergraduate_stipend_counts(
    field, count, error, answers, phs_398_training_budget_generated_v2_0
):
    answers["periods"][0]["undergraduate"] = {field: count}
    errors = _errors(answers, phs_398_training_budget_generated_v2_0)
    if error:
        assert (error, f"$.periods[0].undergraduate.{field}") in errors
    else:
        assert not errors


@pytest.mark.parametrize("group", ["postdoc_degree", "postdoc_non_degree"])
@pytest.mark.parametrize("level", range(8))
def test_trainee_count_by_stipend_level(
    group, level, answers, phs_398_training_budget_generated_v2_0
):
    field = f"stipend_level{level}"
    answers["periods"][0][group] = {field: 1000}
    assert ("maximum", f"$.periods[0].{group}.{field}") in _errors(
        answers, phs_398_training_budget_generated_v2_0
    )


@pytest.mark.parametrize(
    "field",
    [
        "trainee_travel",
        "training_related_expenses",
        "research_direct_costs",
        "consortium_training_costs",
    ],
)
def test_other_direct_costs(field, answers, phs_398_training_budget_generated_v2_0):
    answers["periods"][0]["other_direct_costs"] = {field: "1000000000000.00"}
    assert ("maxLength", "$.periods[0].other_direct_costs." + field) in _errors(
        answers, phs_398_training_budget_generated_v2_0
    )


def test_justification_belongs_to_application(
    answers, enable_factory_create, phs_398_training_budget_generated_v2_0
):
    form = phs_398_training_budget_generated_v2_0
    upload = answers["justification"]

    application_form = setup_application_for_form_validation(
        answers,
        json_schema=form.form_json_schema,
        rule_schema=form.form_rule_schema,
        attachment_ids=[upload],
    )
    assert validate_application_form(application_form, ApplicationAction.MODIFY) == []

    foreign = ApplicationAttachmentFactory.create()
    answers["justification"] = str(foreign.application_attachment_id)
    application_form.application_response = answers
    errors = validate_application_form(application_form, ApplicationAction.MODIFY)
    assert [(error.type, error.field) for error in errors] == [
        (ValidationErrorType.UNKNOWN_APPLICATION_ATTACHMENT, "$.justification")
    ]
