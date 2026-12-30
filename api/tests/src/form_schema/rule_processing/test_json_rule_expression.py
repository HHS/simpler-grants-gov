import uuid
from typing import Any

import pytest

from src.form_schema.rule_processing.json_rule_processor import process_rule_schema_for_context
from tests.src.db.models.factories import ApplicationFormFactory, CompetitionFormFactory
from tests.src.form_schema.rule_processing.conftest import setup_context


def field(path: str) -> dict:
    return {"$get": path}


def expression_rule(expression: Any, **settings) -> dict:
    return {"gg_pre_population": {"rule": "expression", "expression": expression, **settings}}


def prefill_rule(expression: dict) -> dict:
    return {"gg_pre_population": {"rule": "prefill", "expression": expression}}


def run_rules(json_data: dict, rule_schema: dict, **setup_params) -> dict:
    context = setup_context(json_data, rule_schema, **setup_params)
    process_rule_schema_for_context(context)
    return context.json_data


class TestExpressionMatchesNamedRules:
    """An expression rule writes the same value as the named rule it replaces."""

    @pytest.mark.parametrize(
        "data",
        [
            pytest.param({}, id="blank inputs"),
            pytest.param({"x": "1.43", "y": "2.61"}, id="amounts"),
            pytest.param({"x": "1.00", "y": None}, id="null input"),
            pytest.param({"x": "1.005"}, id="third decimal place"),
            pytest.param({"x": "-3.50", "y": "1.25"}, id="negative amount"),
        ],
    )
    def test_sum_matches_sum_monetary(self, enable_factory_create, data):
        result = run_rules(
            data,
            {
                "named": {"gg_pre_population": {"rule": "sum_monetary", "fields": ["x", "y"]}},
                "expression": expression_rule({"$sum": [field("x"), field("y")]}, result="money"),
            },
        )
        assert result["expression"] == result["named"]

    @pytest.mark.parametrize(
        "lines",
        [
            pytest.param([], id="empty list"),
            pytest.param([{"amount": "1.50"}, {}, {"amount": "2.00"}], id="blank item"),
        ],
    )
    def test_sum_over_list_matches_sum_monetary(self, enable_factory_create, lines):
        result = run_rules(
            {"lines": lines},
            {
                "named": {
                    "gg_pre_population": {"rule": "sum_monetary", "fields": ["lines[*].amount"]}
                },
                "expression": expression_rule(
                    {"$sum": {"$each": {"items": field("lines"), "return": field("amount")}}},
                    result="money",
                ),
            },
        )
        assert result["expression"] == result["named"]

    @pytest.mark.parametrize(
        "data",
        [
            pytest.param({"a": "10.00", "b": "2.50", "c": "0.25"}, id="amounts"),
            pytest.param({"a": "10.00", "c": "0.25"}, id="blank deduction"),
        ],
    )
    def test_subtract_matches_subtract_monetary(self, enable_factory_create, data):
        result = run_rules(
            data,
            {
                "named": {
                    "gg_pre_population": {"rule": "subtract_monetary", "fields": ["a", "b", "c"]}
                },
                "expression": expression_rule(
                    {"$subtract": {"value": field("a"), "minus": [field("b"), field("c")]}},
                    result="money",
                ),
            },
        )
        assert result["expression"] == result["named"]

    @pytest.mark.parametrize(
        "data",
        [
            pytest.param({"x": "1000.00", "p": 5}, id="whole result"),
            pytest.param({"x": "333.33", "p": 15}, id="rounded result"),
        ],
    )
    def test_percent_of_matches_multiply_by_percentage(self, enable_factory_create, data):
        result = run_rules(
            data,
            {
                "named": {
                    "gg_pre_population": {
                        "rule": "multiply_by_percentage",
                        "amount": "x",
                        "percentage": "p",
                    }
                },
                "expression": expression_rule(
                    {"$multiply": [field("x"), field("p"), 0.01]}, result="money"
                ),
            },
        )
        assert result["expression"] == result["named"]

    @pytest.mark.parametrize(
        "expression,data",
        [
            pytest.param(
                {"$subtract": {"value": field("a"), "minus": [field("b")]}},
                {"b": "5.00"},
                id="subtract from blank amount",
            ),
            pytest.param(
                {"$multiply": [field("x"), field("p"), 0.01]},
                {"x": "1000.00"},
                id="percent of blank percentage",
            ),
        ],
    )
    def test_blank_operand_leaves_field_unset(self, enable_factory_create, expression, data):
        result = run_rules(data, {"expression": expression_rule(expression, result="money")})
        assert "expression" not in result


class TestExpressionRule:

    def test_array_item_reads_its_own_fields(self, enable_factory_create):
        result = run_rules(
            {"lines": [{"quantity": 2, "price": "1.50"}, {"quantity": 3, "price": "2.00"}]},
            {
                "lines": {
                    "gg_type": "array",
                    "total": expression_rule(
                        {"$multiply": [field("quantity"), field("price")]}, result="money"
                    ),
                }
            },
        )
        assert [line["total"] for line in result["lines"]] == ["3.00", "6.00"]

    def test_array_item_reads_form_fields_through_input(self, enable_factory_create):
        result = run_rules(
            {"rate": 2, "lines": [{"amount": "1.50"}, {"amount": "2.00"}]},
            {
                "lines": {
                    "gg_type": "array",
                    "total": expression_rule(
                        {"$multiply": [field("amount"), field("$$INPUT.rate")]}, result="money"
                    ),
                }
            },
        )
        assert [line["total"] for line in result["lines"]] == ["3.00", "4.00"]

    def test_later_order_reads_earlier_result(self, enable_factory_create):
        result = run_rules(
            {"a": "1.00", "b": "2.00", "c": "3.00"},
            {
                "subtotal": expression_rule(
                    {"$sum": [field("a"), field("b")]}, result="money", order=1
                ),
                "total": expression_rule(
                    {"$sum": [field("subtotal"), field("c")]}, result="money", order=2
                ),
            },
        )
        assert result["total"] == "6.00"

    def test_missing_result_removes_field(self, enable_factory_create):
        result = run_rules({"copy": "stale"}, {"copy": expression_rule(field("absent"))})
        assert "copy" not in result

    def test_expression_error_removes_field(self, enable_factory_create):
        rule = expression_rule({"$lookup": {"value": field("code"), "in": {"a": "A"}}})
        result = run_rules({"code": ["a"], "label": "stale"}, {"label": rule})
        assert "label" not in result

    def test_integer_result_writes_whole_number(self, enable_factory_create):
        result = run_rules(
            {"people": [{}, {}]},
            {"people_count": expression_rule({"$count": field("people")}, result="integer")},
        )
        assert result["people_count"] == 2

    def test_money_result_writes_each_item_of_list(self, enable_factory_create):
        rule = expression_rule(
            {"$each": {"items": field("lines"), "return": field("amount")}}, result="money"
        )
        result = run_rules({"lines": [{"amount": 5}, {}, {"amount": "1.5"}]}, {"amounts": rule})
        assert result["amounts"] == ["5.00", None, "1.50"]

    def test_fraction_for_integer_result_removes_field(self, enable_factory_create):
        result = run_rules(
            {"a": 1, "b": 4, "share": 5},
            {
                "share": expression_rule(
                    {"$divide": {"value": field("a"), "by": field("b")}}, result="integer"
                )
            },
        )
        assert "share" not in result

    def test_number_without_result_setting_writes_json_number(self, enable_factory_create):
        result = run_rules(
            {"a": 3, "b": 4},
            {"share": expression_rule({"$divide": {"value": field("a"), "by": field("b")}})},
        )
        assert result["share"] == pytest.approx(0.75)

    def test_non_number_result_writes_value_as_is(self, enable_factory_create):
        rule = expression_rule(
            {
                "$if": {
                    "condition": {
                        "$is": {"left": field("type"), "operator": "eq", "right": "Revision"}
                    },
                    "then": "Yes",
                    "else": "No",
                }
            }
        )
        result = run_rules({"type": "Revision"}, {"is_revision": rule})
        assert result["is_revision"] == "Yes"


@pytest.fixture
def add_source_form(create_test_form, db_session):
    """Add a form with a common mapping and saved answers to the context's application."""

    def _add(context, common_root: dict, answers: dict) -> uuid.UUID:
        application = context.application_form.application
        form = create_test_form(form_name="Source Form")
        form.common_mapping = {"root": common_root}
        competition_form = CompetitionFormFactory.create(
            competition=application.competition, form=form
        )
        ApplicationFormFactory.create(
            application=application, competition_form=competition_form, application_response=answers
        )
        db_session.refresh(application)
        return form.form_id

    return _add


ANIMALS_COMMON = {"research": {"animals_used": field("animals.used")}}


class TestPrefillRule:

    def test_organization_value_fills_field(self, enable_factory_create):
        result = run_rules(
            {},
            {"uei": prefill_rule(field("organization.uei"))},
            has_organization=True,
            uei="PREFILL12345",
        )
        assert result["uei"] == "PREFILL12345"

    def test_opportunity_value_fills_field(self, enable_factory_create):
        result = run_rules(
            {},
            {"number": prefill_rule(field("opportunity.opportunity_number"))},
            opportunity_number="ABC-123",
        )
        assert result["number"] == "ABC-123"

    @pytest.mark.parametrize(
        "data",
        [
            pytest.param({"title": "stale"}, id="saved answer"),
            pytest.param({}, id="blank answer"),
        ],
    )
    def test_missing_opportunity_value_removes_field(self, enable_factory_create, data):
        result = run_rules(
            data,
            {"title": prefill_rule(field("opportunity.competition_title"))},
            competition_title=None,
        )
        assert "title" not in result

    def test_source_form_answer_fills_field(self, enable_factory_create, add_source_form):
        context = setup_context(
            {}, {"animals_used": prefill_rule(field("common.research.animals_used"))}
        )
        source_id = add_source_form(context, ANIMALS_COMMON, {"animals": {"used": False}})
        context.application_form.form.prefill_sources = [source_id]

        process_rule_schema_for_context(context)

        assert context.json_data["animals_used"] is False

    def test_first_listed_form_with_value_wins(self, enable_factory_create, add_source_form):
        context = setup_context(
            {},
            {
                "animals_used": prefill_rule(field("common.research.animals_used")),
                "humans_used": prefill_rule(field("common.research.humans_used")),
            },
        )
        common = {
            "research": {
                "animals_used": field("animals.used"),
                "humans_used": field("humans.used"),
            }
        }
        first = add_source_form(context, common, {"animals": {"used": True}})
        second = add_source_form(
            context, common, {"animals": {"used": False}, "humans": {"used": False}}
        )
        context.application_form.form.prefill_sources = [first, second]

        process_rule_schema_for_context(context)

        assert context.json_data == {"animals_used": True, "humans_used": False}

    def test_skips_listed_form_not_in_application(
        self, enable_factory_create, add_source_form, create_test_form
    ):
        context = setup_context(
            {}, {"animals_used": prefill_rule(field("common.research.animals_used"))}
        )
        missing = create_test_form(form_name="Missing Form").form_id
        present = add_source_form(context, ANIMALS_COMMON, {"animals": {"used": True}})
        context.application_form.form.prefill_sources = [missing, present]

        process_rule_schema_for_context(context)

        assert context.json_data["animals_used"] is True

    def test_list_comes_whole_from_one_form(self, enable_factory_create, add_source_form):
        context = setup_context({}, {"contacts": prefill_rule(field("common.contacts"))})
        common = {"contacts": field("contacts")}
        first = add_source_form(context, common, {"contacts": [{"name": "Ada"}]})
        second = add_source_form(
            context, common, {"contacts": [{"name": "Grace"}, {"name": "Hal"}]}
        )
        context.application_form.form.prefill_sources = [first, second]

        process_rule_schema_for_context(context)

        assert context.json_data["contacts"] == [{"name": "Ada"}]

    def test_unanswered_source_removes_saved_answer(self, enable_factory_create, add_source_form):
        context = setup_context(
            {"animals_used": True},
            {"animals_used": prefill_rule(field("common.research.animals_used"))},
        )
        source_id = add_source_form(context, ANIMALS_COMMON, {})
        context.application_form.form.prefill_sources = [source_id]

        process_rule_schema_for_context(context)

        assert "animals_used" not in context.json_data

    def test_unlisted_form_is_ignored(self, enable_factory_create, add_source_form):
        context = setup_context(
            {}, {"animals_used": prefill_rule(field("common.research.animals_used"))}
        )
        add_source_form(context, ANIMALS_COMMON, {"animals": {"used": True}})

        process_rule_schema_for_context(context)

        assert "animals_used" not in context.json_data


class TestPopulationCondition:
    COPIED = {"$is": {"left": field("copied"), "operator": "eq", "right": True}}
    BLANK = {"$not": {"$exists": field("title")}}

    @pytest.mark.parametrize(
        "copied,expected",
        [
            pytest.param(True, "Copied", id="condition true"),
            pytest.param(False, "Typed", id="condition false"),
        ],
    )
    def test_writes_value_only_when_condition_is_true(
        self, enable_factory_create, copied, expected
    ):
        result = run_rules(
            {"copied": copied, "title": "Typed"},
            {"title": expression_rule("Copied", when=self.COPIED)},
        )
        assert result["title"] == expected

    def test_false_condition_leaves_answer_when_prefill_has_no_value(self, enable_factory_create):
        rule = prefill_rule(field("opportunity.competition_title"))
        rule["gg_pre_population"]["when"] = self.COPIED
        result = run_rules(
            {"copied": False, "title": "Typed"}, {"title": rule}, competition_title=None
        )
        assert result["title"] == "Typed"

    @pytest.mark.parametrize(
        "data,expected",
        [
            pytest.param({}, "Default", id="blank answer"),
            pytest.param({"title": "Typed"}, "Typed", id="answered"),
        ],
    )
    def test_condition_uses_answer_before_rule_runs(self, enable_factory_create, data, expected):
        result = run_rules(data, {"title": expression_rule("Default", when=self.BLANK)})
        assert result["title"] == expected

    def test_condition_uses_field_populated_by_earlier_rule(self, enable_factory_create):
        result = run_rules(
            {"title": "Typed"},
            {
                "copied": expression_rule(True),
                "title": expression_rule("Copied", when=self.COPIED, order=2),
            },
        )
        assert result == {"copied": True, "title": "Copied"}


class TestAttachmentCondition:
    RESUBMISSION = {"$is": {"left": field("type"), "operator": "eq", "right": "Resubmission"}}

    def collected_ids(self, application_type: str, attachment_id: str) -> set[str]:
        context = setup_context(
            {"type": application_type, "intro": attachment_id},
            {"intro": {"gg_validation": {"rule": "attachment", "when": self.RESUBMISSION}}},
            attachment_ids=[attachment_id],
        )
        process_rule_schema_for_context(context)
        return context.attachment_ids

    def test_attachment_collected_when_condition_is_true(self, enable_factory_create):
        attachment_id = str(uuid.uuid4())
        assert self.collected_ids("Resubmission", attachment_id) == {attachment_id}

    def test_attachment_skipped_when_condition_fails(self, enable_factory_create):
        assert self.collected_ids("New", str(uuid.uuid4())) == set()

    @pytest.mark.parametrize(
        "condition_path,data_for",
        [
            ("type", lambda kind: {"people": [{"type": kind}]}),
            ("$$INPUT.type", lambda kind: {"type": kind, "people": [{}]}),
        ],
        ids=["item field", "form field"],
    )
    def test_attachment_in_list_follows_condition(
        self, enable_factory_create, condition_path, data_for
    ):
        condition = {
            "$is": {"left": field(condition_path), "operator": "eq", "right": "Resubmission"}
        }
        rule_schema = {
            "people": {
                "gg_type": "array",
                "biosketch": {"gg_validation": {"rule": "attachment", "when": condition}},
            }
        }
        collected = {}
        for kind in ["Resubmission", "New"]:
            attachment_id = str(uuid.uuid4())
            data = data_for(kind)
            data["people"][0]["biosketch"] = attachment_id
            context = setup_context(data, rule_schema, attachment_ids=[attachment_id])
            process_rule_schema_for_context(context)
            collected[kind] = context.attachment_ids == {attachment_id}
        assert collected == {"Resubmission": True, "New": False}
