"""Run the ``prefill`` rule: copy a value from other forms, the organization, or the opportunity.

The rule evaluates a ``$``-JSON expression against the form's sources instead of its answers:

    {"rule": "prefill", "expression": {"$get": "common.research.animals_used"}}

The sources are ``common``, the common model built from the forms in the form's
``prefill_sources``, ``organization``, and ``opportunity`` (``build_sources``). When the
expression gives no value, the answer that's saved in the field is unchanged.
"""

import logging
from typing import Any

from src.db.models.competition_models import ApplicationForm
from src.form_schema.expression import evaluate, to_json
from src.form_schema.rule_processing.json_rule_context import JsonRule, JsonRuleContext
from src.form_schema.rule_processing.json_rule_expression import (
    EVALUATION_ERRORS,
    evaluate_rule,
    only_when,
)
from src.form_schema.rule_processing.json_rule_field_population import (
    get_agency_name,
    get_assistance_listing_number,
    get_assistance_listing_program_title,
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
    },
}

# =============================================================================
# RULES
# =============================================================================


def prefill(context: JsonRuleContext, json_rule: JsonRule) -> Any:
    """Evaluate the rule's expression against the form's sources (``build_sources``).

    When the expression gives no value, return the answer that's saved in the field, such as
    one the applicant typed or a default from an earlier run.
    """
    if context.sources is None:
        context.sources = build_sources(context, json_rule)
    value = evaluate_rule(context, json_rule, context.sources)
    if value is None:
        return get_nested_value(context.json_data, json_rule.path)
    return value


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
PREFILL_RULES = {"prefill": only_when(prefill)}


# =============================================================================
# COMMON MODEL
# =============================================================================


def build_common(application_form: ApplicationForm) -> dict[str, Any]:
    """Return the common model for a form, built from the forms in its ``prefill_sources``.

    Map each form in ``prefill_sources`` that the application contains through its
    ``common_mapping``. Take each field from the first form with a value, and each list whole
    from one form.
    """
    form_ids = application_form.form.prefill_sources or []
    others = {
        other.form_id: other
        for other in application_form.application.application_forms
        if other is not application_form
    }

    common: dict[str, Any] = {}
    for form_id in form_ids:
        source = others.get(form_id)
        if source is None or source.form.common_mapping is None:
            continue
        try:
            mapped = map_to_common(source.form.common_mapping, source.application_response)
        except EVALUATION_ERRORS:
            logger.exception(
                "Failed to map form answers to the common model",
                extra={"application_form_id": source.application_form_id, "form_id": form_id},
            )
            continue
        common = _fill_missing(common, mapped)
    return common


def map_to_common(common_mapping: dict[str, Any], answers: dict[str, Any] | None) -> dict:
    """Return a form's answers mapped through its ``common_mapping``, whose ``root`` is a
    structure shaped like the common model."""
    mapped = evaluate(common_mapping["root"], answers or {}, transforms=registered_transforms())
    return to_json(mapped) if isinstance(mapped, dict) else {}


# =============================================================================
# HELPERS
# =============================================================================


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
