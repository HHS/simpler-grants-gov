"""Engine behavior the shared expression cases don't cover."""

from decimal import Decimal

import pytest

from src.form_schema.expression import MISSING, ExpressionError, evaluate
from src.services.xml_generation.expression_transforms import registered_transforms
from src.services.xml_generation.value_transformers import ValueTransformationError


class TestWords:

    def test_literal_returns_object_unevaluated(self):
        assert evaluate({"$literal": {"$get": "x"}}, {}) == {"$get": "x"}

    def test_transform_applies_registered_transform(self):
        expression = {"$transform": {"name": "boolean_to_yes_no", "value": {"$get": "x"}}}
        assert evaluate(expression, {"x": False}, transforms=registered_transforms()) == "N: No"

    def test_math_returns_exact_decimal(self):
        expression = {"$sum": [{"$get": "a"}, {"$get": "b"}]}
        assert evaluate(expression, {"a": 0.1, "b": 0.2}) == Decimal("0.3")

    def test_decimal_strings_compare_as_strings(self):
        expression = {"$is": {"left": "9.00", "operator": "lt", "right": "10.00"}}
        assert evaluate(expression, {}) is False


class TestScope:

    def test_input_path_reads_data_from_given_scope(self):
        data = {"rate": 2, "lines": [{"amount": 3}]}
        expression = {"$get": "$$INPUT.rate"}
        assert evaluate(expression, data, scope=data["lines"][0]) == 2

    def test_current_path_reads_scope(self):
        assert evaluate({"$get": "$$CURRENT.amount"}, {}, scope={"amount": 3}) == 3


class TestStructure:

    def test_structure_leaves_out_missing_values(self):
        structure = {"name": {"$get": "name"}, "title": {"$get": "title"}}
        assert evaluate(structure, {"name": "Ada"}) == {"name": "Ada"}

    def test_structure_without_values_is_missing(self):
        structure = {"contact": {"name": {"$get": "name"}}}
        assert evaluate(structure, {}) is MISSING


class TestErrors:

    @pytest.mark.parametrize(
        "expression",
        [
            pytest.param({"$unknown": 1}, id="unknown word"),
            pytest.param({"$field": "x"}, id="field word"),
            pytest.param({"$get": "x", "other": 1}, id="word beside other keys"),
            pytest.param({"$get": "$$TARGET.x"}, id="unsupported root"),
            pytest.param({"$get": "sites[1:]"}, id="range"),
            pytest.param({"$is": {"left": 1, "operator": "~", "right": 1}}, id="unknown operator"),
            pytest.param(
                {"$is": {"left": 1, "operator": "!=", "right": 2}}, id="not equal operator"
            ),
            pytest.param(
                {"$is": {"left": [1], "operator": "contains", "right": 1}}, id="contains operator"
            ),
            pytest.param({"$if": {"then": 1}}, id="missing condition"),
        ],
    )
    def test_invalid_expression_raises_error(self, expression):
        with pytest.raises(ExpressionError):
            evaluate(expression, {})

    def test_error_names_expression_location(self):
        expression = {"total": {"$sum": [1, {"$lookup": {"value": [1], "in": {"a": 1}}}]}}
        with pytest.raises(ExpressionError, match=r"^\$\.total\.\$sum\[1\]\.\$lookup: value must"):
            evaluate(expression, {})

    def test_transform_parameter_error_raises_transformation_error(self):
        expression = {
            "$transform": {"name": "boolean_to_yes_no", "value": True, "params": {"x": 1}}
        }
        with pytest.raises(ValueTransformationError):
            evaluate(expression, {}, transforms=registered_transforms())
