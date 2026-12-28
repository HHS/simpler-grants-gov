import uuid
from unittest import mock

import jsonschema
import pytest

from src.api.response import ValidationErrorDetail
from src.constants.lookup_constants import FormType
from src.db.models.competition_models import Form
from src.form_schema import jsonschema_validator
from src.form_schema.jsonschema_validator import validate_json_schema, validate_json_schema_for_form

# Form with a fairly simple JsonSchema
SIMPLE_FORM = Form(
    form_id=uuid.UUID("00000000-0000-0000-0000-000000000001"),
    form_name="Simple Test Form",
    short_form_name="simple_test",
    form_version="1.0",
    agency_code="SGG",
    form_ui_schema={},
    form_json_schema={
        "type": "object",
        "properties": {
            # Note that format validation by default is not enabled, so we're testing that it works
            "StrField": {"type": "string", "maxLength": 20, "format": "email"},
            "IntField": {"type": "integer", "maximum": 1000},
        },
        "required": ["StrField"],
    },
)

IF_THEN_FORM = Form(
    form_id=uuid.UUID("00000000-0000-0000-0000-000000000002"),
    form_name="If Then Test Form",
    short_form_name="if_then_test",
    form_version="1.0",
    agency_code="SGG",
    form_ui_schema={},
    form_json_schema={
        "type": "object",
        "properties": {"StrField": {"type": "string"}, "IntField": {"type": "integer"}},
        "if": {"properties": {"StrField": {"const": "BigValue"}}},
        "then": {"properties": {"IntField": {"minimum": 500}}},
        "else": {"properties": {"IntField": {"maximum": 10}}},
    },
)

NESTED_REQUIRED = Form(
    form_id=uuid.UUID("00000000-0000-0000-0000-000000000003"),
    form_name="Nested Required Test Form",
    short_form_name="nested_required_test",
    form_version="1.0",
    agency_code="SGG",
    form_ui_schema={},
    form_json_schema={
        "type": "object",
        "properties": {
            "nested": {
                "type": "object",
                "properties": {
                    "nested_field": {"type": "string"},
                    "nested_field2": {"type": "string"},
                },
                "required": ["nested_field", "nested_field2"],
            },
            "other_field": {"type": "string"},
        },
        "required": ["other_field"],
    },
)

TABLE_FORM = Form(
    form_id=uuid.UUID("00000000-0000-0000-0000-000000000004"),
    form_name="Table Test Form",
    short_form_name="table_test",
    form_version="1.0",
    agency_code="SGG",
    form_type=FormType.SF424C,
    form_ui_schema={},
    form_json_schema={
        "type": "object",
        "properties": {
            "budget_information": {
                "type": "object",
                "properties": {
                    "construction": {
                        "type": "object",
                        "properties": {
                            "total_cost": {"type": "number"},
                            "non_allowable_cost": {"type": "number"},
                        },
                        "required": ["total_cost"],
                        "title": "Construction",
                    },
                    "equipment": {
                        "type": "object",
                        "properties": {
                            "total_cost": {"type": "number"},
                        },
                        "required": ["total_cost"],
                        "title": "Equipment",
                    },
                },
                "required": [],
            },
            "federal_percentage_share": {"type": "number"},
        },
        "required": ["federal_percentage_share"],
    },
)

# Same shape as TABLE_FORM, but without form_type=SF424C, to prove that a
# "title" on a required object only affects messages for forms that opt in
# to TABLE_VALIDATOR - not every form that happens to use "title".
NON_TABLE_FORM_WITH_TITLE = Form(
    form_id=uuid.UUID("00000000-0000-0000-0000-000000000005"),
    form_name="Non-Table Form With Title",
    short_form_name="non_table_test",
    form_version="1.0",
    agency_code="SGG",
    form_ui_schema={},
    form_json_schema={
        "type": "object",
        "properties": {
            "construction": {
                "type": "object",
                "properties": {"total_cost": {"type": "number"}},
                "required": ["total_cost"],
                "title": "Construction",
            },
        },
        "required": [],
    },
)


@pytest.mark.parametrize(
    "data,expected_issues",
    [
        # Happy request
        ({"StrField": "Bob@mail.com", "IntField": 5}, []),
        # Empty request
        (
            {},
            [
                ValidationErrorDetail(
                    message="'StrField' is a required property", type="required", field="$.StrField"
                )
            ],
        ),
        # Exceed max length
        (
            {"StrField": "bobsmith@fakemail.com", "IntField": 1005},
            [
                ValidationErrorDetail(
                    message="'bobsmith@fakemail.com' is too long",
                    type="maxLength",
                    field="$.StrField",
                ),
                ValidationErrorDetail(
                    message="1005 is greater than the maximum of 1000",
                    type="maximum",
                    field="$.IntField",
                ),
            ],
        ),
        # Bad format
        (
            {"StrField": "not an email"},
            [
                ValidationErrorDetail(
                    message="'not an email' is not a 'email'",
                    type="format",
                    field="$.StrField",
                )
            ],
        ),
        # Bad types
        (
            {"StrField": 4, "IntField": "hello"},
            [
                ValidationErrorDetail(
                    message="4 is not of type 'string'", type="type", field="$.StrField"
                ),
                ValidationErrorDetail(
                    message="'hello' is not of type 'integer'", type="type", field="$.IntField"
                ),
            ],
        ),
        # Null values
        (
            {"StrField": None, "IntField": None},
            [
                ValidationErrorDetail(
                    message="None is not of type 'string'", type="type", field="$.StrField"
                ),
                ValidationErrorDetail(
                    message="None is not of type 'integer'", type="type", field="$.IntField"
                ),
            ],
        ),
    ],
)
def test_validate_json_schema_for_form_simple(data, expected_issues):
    validation_issues = validate_json_schema_for_form(data, SIMPLE_FORM)

    assert set(validation_issues) == set(expected_issues)


@pytest.mark.parametrize(
    "data,expected_issues",
    [
        ({"StrField": "BigValue", "IntField": 600}, []),
        (
            {"StrField": "BigValue", "IntField": 1},
            [
                ValidationErrorDetail(
                    message="1 is less than the minimum of 500", type="minimum", field="$.IntField"
                )
            ],
        ),
        (
            {"StrField": "SomethingElse", "IntField": 600},
            [
                ValidationErrorDetail(
                    message="600 is greater than the maximum of 10",
                    type="maximum",
                    field="$.IntField",
                )
            ],
        ),
        ({"StrField": "SomethingElse", "IntField": 1}, []),
    ],
)
def test_validate_json_schema_for_form_if_then(data, expected_issues):
    """This is mostly a sanity test that conditional validation looks the same"""
    validation_issues = validate_json_schema_for_form(data, IF_THEN_FORM)

    assert set(validation_issues) == set(expected_issues)


def test_validate_json_schema_for_invalid_schema():
    with pytest.raises(jsonschema.exceptions.SchemaError, match="Failed validating"):
        validate_json_schema({}, {"properties": ["hello"]})


def test_validate_json_schema_required_path():
    validation_issues = validate_json_schema_for_form({"nested": {}}, NESTED_REQUIRED)
    assert len(validation_issues) == 3

    assert set(validation_issues) == {
        ValidationErrorDetail(
            type="required",
            message="'nested_field' is a required property",
            field="$.nested.nested_field",
        ),
        ValidationErrorDetail(
            type="required",
            message="'nested_field2' is a required property",
            field="$.nested.nested_field2",
        ),
        ValidationErrorDetail(
            type="required", message="'other_field' is a required property", field="$.other_field"
        ),
    }


@pytest.mark.parametrize(
    "data,expected_issues",
    [
        (
            {
                "budget_information": {
                    "construction": {"total_cost": 100},
                    "equipment": {"total_cost": 100},
                },
                "federal_percentage_share": 10,
            },
            [],
        ),
        (
            {
                "budget_information": {"construction": {}, "equipment": {"total_cost": 100}},
                "federal_percentage_share": 10,
            },
            [
                ValidationErrorDetail(
                    type="required",
                    message="Construction Total Cost is required",
                    field="$.budget_information.construction.total_cost",
                )
            ],
        ),
        (
            {
                "budget_information": {"construction": {"total_cost": 100}, "equipment": {}},
                "federal_percentage_share": 10,
            },
            [
                ValidationErrorDetail(
                    type="required",
                    message="Equipment Total Cost is required",
                    field="$.budget_information.equipment.total_cost",
                )
            ],
        ),
        (
            {
                "budget_information": {
                    "construction": {"total_cost": 100},
                    "equipment": {"total_cost": 100},
                }
            },
            [
                ValidationErrorDetail(
                    type="required",
                    message="'federal_percentage_share' is a required property",
                    field="$.federal_percentage_share",
                )
            ],
        ),
    ],
)
def test_validate_json_schema_table_form_title(data, expected_issues):
    validation_issues = validate_json_schema_for_form(data, TABLE_FORM)

    assert set(validation_issues) == set(expected_issues)


def test_validate_json_schema_title_ignored_outside_table_validator():
    """A "title" on a required object only triggers the custom message for
    forms using TABLE_VALIDATOR (SF-424C) - any other form keeps the default
    message even if it happens to set "title" on the same object."""
    validation_issues = validate_json_schema_for_form(
        {"construction": {}}, NON_TABLE_FORM_WITH_TITLE
    )

    assert validation_issues == [
        ValidationErrorDetail(
            type="required",
            message="'total_cost' is a required property",
            field="$.construction.total_cost",
        )
    ]


def test_validate_json_schema_checks_each_schema_once(monkeypatch):
    check_schema = mock.Mock(wraps=jsonschema_validator.OUR_VALIDATOR.check_schema)
    monkeypatch.setattr(jsonschema_validator.OUR_VALIDATOR, "check_schema", check_schema)
    jsonschema_validator._get_cached_validator.cache_clear()
    schema = {"type": "object", "required": ["name"], "properties": {"name": {"type": "string"}}}

    first = validate_json_schema({}, schema)
    second = validate_json_schema({}, {**schema})
    validate_json_schema({}, {**schema, "required": []})

    assert (
        first
        == second
        == [
            ValidationErrorDetail(
                message="'name' is a required property", type="required", field="$.name"
            )
        ]
    )
    assert check_schema.call_count == 2


def test_validate_json_schema_returns_errors_in_schema_order():
    jsonschema_validator._get_cached_validator.cache_clear()
    schema = {
        "type": "object",
        "required": ["zip_code", "applicant_name"],
        "properties": {
            "zip_code": {"type": "string", "maxLength": 5},
            "applicant_name": {"type": "string"},
            "budget": {"type": "number"},
        },
    }

    errors = validate_json_schema({"zip_code": "1234567", "budget": "abc"}, schema)

    assert [(error.type, error.field) for error in errors] == [
        ("required", "$.applicant_name"),
        ("maxLength", "$.zip_code"),
        ("type", "$.budget"),
    ]
