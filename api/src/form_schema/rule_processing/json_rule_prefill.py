"""Run the ``prefill`` rule: copy a value from other forms, the organization, or the opportunity.

The rule evaluates a ``$``-JSON expression against the form's sources instead of its answers:

    {"rule": "prefill", "expression": {"$get": "common.research.animals_used"}}

The sources are ``common``, the common model built from the forms in the form's
``prefill_sources``, ``organization``, and ``opportunity`` (``build_sources``). When the
expression gives no value, the rule removes the field's answer.
"""

import dataclasses
import logging
import re
from collections.abc import Iterator
from typing import Any

from src.api.response import ValidationErrorDetail
from src.db.models.competition_models import ApplicationForm
from src.form_schema.expression import evaluate, holds, to_json
from src.form_schema.rule_processing.json_rule_context import JsonRule, JsonRuleContext
from src.form_schema.rule_processing.json_rule_expression import (
    EVALUATION_ERRORS,
    evaluate_rule,
    get_item_scope,
)
from src.form_schema.rule_processing.json_rule_field_population import (
    get_agency_name,
    get_assistance_listing_number,
    get_assistance_listing_program_title,
    get_competition_closing_date,
    get_competition_title,
    get_opportunity_number,
    get_opportunity_title,
    get_public_competition_id,
    get_uei,
    population_func,
)
from src.services.xml_generation.expression_transforms import registered_transforms
from src.util.dict_util import get_nested_value

logger = logging.getLogger(__name__)

# An array index in a path step: the "[0]" in "contacts[0]"
_ARRAY_INDEX = re.compile(r"\[[0-9]+\]")

# Read each source value with the population rule of the same name
SOURCE_READERS: dict[str, dict[str, population_func]] = {
    "organization": {"uei": get_uei},
    "opportunity": {
        "opportunity_number": get_opportunity_number,
        "opportunity_title": get_opportunity_title,
        "agency_name": get_agency_name,
        "assistance_listing_number": get_assistance_listing_number,
        "assistance_listing_program_title": get_assistance_listing_program_title,
        "public_competition_id": get_public_competition_id,
        "competition_title": get_competition_title,
        "competition_closing_date": get_competition_closing_date,
    },
}

# =============================================================================
# RULES
# =============================================================================


def prefill(context: JsonRuleContext, json_rule: JsonRule) -> Any:
    """Evaluate the rule's expression against the form's sources (``build_sources``).

    Return None when the expression gives no value, which removes the field's answer. While
    the rule's ``when`` condition is false, the rule doesn't run, so an answer the applicant
    typed doesn't change.
    """
    if context.sources is None:
        context.sources = build_sources(context, json_rule)
    return evaluate_rule(context, json_rule, context.sources)


def build_sources(context: JsonRuleContext, json_rule: JsonRule) -> dict[str, Any]:
    """Return the prefill sources: ``common``, ``organization``, and ``opportunity``.
    Leave out None values, so the expression reads them as missing.
    """
    sources: dict[str, Any] = {"common": build_common(context.application_form)}
    for source, readers in SOURCE_READERS.items():
        values = {name: read(context, json_rule) for name, read in readers.items()}
        sources[source] = {name: value for name, value in values.items() if value is not None}
    return sources


# Pre-population rules by code, merged into the processor's pre-population rules
PREFILL_RULES = {"prefill": prefill}


# =============================================================================
# COMMON MODEL
# =============================================================================


def build_common(application_form: ApplicationForm) -> dict[str, Any]:
    """Return the common model for a form, built from the forms in its ``prefill_sources``.

    Map each form in ``prefill_sources`` that the application contains through its
    ``common_mapping``. Take each field from the first form with a value, and each list whole
    from one form.
    """
    common: dict[str, Any] = {}
    for source in common_sources(application_form):
        try:
            mapped = map_to_common(source.form.common_mapping or {}, source.application_response)
        except EVALUATION_ERRORS:
            logger.exception(
                "Failed to map form answers to the common model",
                extra={
                    "application_form_id": source.application_form_id,
                    "form_id": source.form_id,
                },
            )
            continue
        common = _fill_missing(common, mapped)
    return common


def common_sources(application_form: ApplicationForm) -> list[ApplicationForm]:
    """Return the forms in ``prefill_sources`` that the application contains and that have a
    ``common_mapping``, highest priority first."""
    others = {
        other.form_id: other
        for other in application_form.application.application_forms
        if other is not application_form and other.form.common_mapping is not None
    }
    form_ids = application_form.form.prefill_sources or []
    return [others[form_id] for form_id in form_ids if form_id in others]


def map_to_common(common_mapping: dict[str, Any], answers: dict[str, Any] | None) -> dict:
    """Return a form's answers mapped through its ``common_mapping``, whose ``root`` is a
    structure shaped like the common model."""
    mapped = evaluate(common_mapping["root"], answers or {}, transforms=registered_transforms())
    return to_json(mapped) if isinstance(mapped, dict) else {}


# =============================================================================
# VALIDATION MESSAGES
# =============================================================================


def add_prefill_to_errors(
    application_form: ApplicationForm, errors: list[ValidationErrorDetail]
) -> list[ValidationErrorDetail]:
    """Return the errors, with a source form's name added to each required-field error on a
    prefilled field.

    For example, "'title' is a required property. Enter it in the SF424 Mandatory Form." The
    applicant can't edit a prefilled field, so the error names the first form in
    ``prefill_sources`` that the application contains and that maps the field. A field inside a
    prefilled object, like ``signer.name.last_name``, uses the object's rule. A rule whose
    ``when`` condition is false names no form, since the applicant can answer the field here.
    """
    sources = common_sources(application_form)
    if not sources:
        return errors
    rule_schema = application_form.form.form_rule_schema or {}
    answers = application_form.application_response or {}

    def source_name(error: ValidationErrorDetail) -> str | None:
        if error.type != "required":
            return None
        path = (error.field or "").removeprefix("$.").split(".")
        prefilled = _prefill_rule_above(rule_schema, path)
        if prefilled is None:
            return None
        depth, rule = prefilled
        if not _when_is_met(rule, answers, path[:depth]):
            return None
        below = [_ARRAY_INDEX.sub("", step) for step in path[depth:]]
        paths = [common + below for common in _common_paths(rule.get("expression"))]
        for source in sources:
            root = (source.form.common_mapping or {}).get("root")
            if any(_maps_path(root, common) for common in paths):
                return source.form.form_name
        return None

    named = []
    for error in errors:
        name = source_name(error)
        if name is not None:
            error = dataclasses.replace(error, message=f"{error.message}. Enter it in the {name}.")
        named.append(error)
    return named


# =============================================================================
# HELPERS
# =============================================================================


def _prefill_rule_above(rule_schema: dict, path: list[str]) -> tuple[int, dict] | None:
    """Return the ``prefill`` rule on ``path`` or the nearest object that contains it, with the
    number of path steps to that rule. For ``["signer", "name", "last_name"]``, return the rule
    on ``signer.name`` when ``last_name`` has none. Rule schemas leave out array indexes."""
    keys = [_ARRAY_INDEX.sub("", step) for step in path]
    for depth in range(len(keys), 0, -1):
        rule = get_nested_value(rule_schema, [*keys[:depth], "gg_pre_population"])
        if isinstance(rule, dict) and rule.get("rule") == "prefill":
            return depth, rule
    return None


def _when_is_met(rule: dict, answers: dict, path: list[str]) -> bool:
    """Return whether a rule's ``when`` condition is true for the answers, or True without one.
    Return False when the condition can't be evaluated."""
    condition = rule.get("when")
    if condition is None:
        return True
    try:
        scope = get_item_scope(answers, path)
        return holds(condition, answers, scope=scope, transforms=registered_transforms())
    except EVALUATION_ERRORS:
        return False


def _fill_missing(base: dict[str, Any], other: dict[str, Any]) -> dict[str, Any]:
    """Return ``base`` plus the fields from ``other`` that ``base`` is missing, merged object
    by object."""
    merged = dict(base)
    for key, value in other.items():
        if key not in merged:
            merged[key] = value
        elif isinstance(merged[key], dict) and isinstance(value, dict):
            merged[key] = _fill_missing(merged[key], value)
    return merged


def _common_paths(expression: Any) -> Iterator[list[str]]:
    """Yield the common model path of each ``$get`` in an expression, without its array
    indexes. ``{"$get": "common.contacts[0].title"}`` gives ``["contacts", "title"]``."""
    if isinstance(expression, list):
        for item in expression:
            yield from _common_paths(item)
    elif isinstance(expression, dict):
        get = expression.get("$get")
        if isinstance(get, str) and get.startswith("common."):
            yield [_ARRAY_INDEX.sub("", step) for step in get.split(".")[1:]]
        for value in expression.values():
            yield from _common_paths(value)


def _maps_path(root: Any, path: list[str]) -> bool:
    """Return whether a ``common_mapping`` root writes ``path``. The root is shaped like the
    common model, so look up each step as a key until an expression writes the rest."""
    node = root
    for step in path:
        if not isinstance(node, dict):
            return False
        if any(key.startswith("$") for key in node):
            return True
        if step not in node:
            return False
        node = node[step]
    return True
