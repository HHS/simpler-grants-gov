import logging
from collections.abc import Callable
from decimal import Decimal
from typing import Any

from src.db.models.opportunity_models import OpportunityAssistanceListing
from src.form_schema.rule_processing.json_rule_context import JsonRule, JsonRuleContext
from src.form_schema.rule_processing.json_rule_expression import (
    build_common,
    evaluate_expression,
    evaluate_rule,
)
from src.form_schema.rule_processing.json_rule_util import get_field_values, populate_nested_value
from src.util.datetime_util import get_now_us_eastern_date
from src.util.decimal_util import ZERO_DECIMAL, convert_monetary_field, quantize_decimal
from src.util.dict_util import get_nested_value

logger = logging.getLogger(__name__)

INDIVIDUAL_UEI = "00000000INDV"
EXCLUDE_VALUE = "exclude_value"
UNKNOWN_VALUE = "unknown"


def get_opportunity_number(context: JsonRuleContext, json_rule: JsonRule) -> str:
    """Get the opportunity number"""
    opportunity_number = context.opportunity.opportunity_number
    if opportunity_number is None:
        # The data model lets opportunity number be null, but in prod
        # there are no null opportunity numbers, this is just a safety net
        # so we always populate something
        logger.error(
            "Opportunity with null opportunity_number run through pre-population",
            extra=context.get_log_context(),
        )
        return UNKNOWN_VALUE

    return opportunity_number


def get_opportunity_title(context: JsonRuleContext, json_rule: JsonRule) -> str:
    """Get the opportunity title"""
    opportunity_title = context.opportunity.opportunity_title
    if opportunity_title is None:
        # The data model lets opportunity title be null, but in prod
        # there are no null opportunity titles, this is just a safety net
        # so we always populate something
        logger.error(
            "Opportunity with null opportunity_title run through pre-population",
            extra=context.get_log_context(),
        )
        return UNKNOWN_VALUE

    return opportunity_title


def get_agency_name(context: JsonRuleContext, json_rule: JsonRule) -> str:
    """Get the agency's name, falling back to agency code if no agency name"""
    if context.opportunity.agency_name is not None:
        return context.opportunity.agency_name

    if context.opportunity.agency_code is not None:
        return context.opportunity.agency_code

    # There are a handful of very old opportunities in prod without an agency
    # attached to them, so this is technically possible, but we shouldn't expect
    # it on anything new with an active competition
    logger.error(
        "Opportunity with null agency_code run through pre-population",
        extra=context.get_log_context(),
    )
    return UNKNOWN_VALUE


def get_current_date(context: JsonRuleContext, json_rule: JsonRule) -> str:
    """Get the current date"""
    return get_now_us_eastern_date().isoformat()


def get_uei(context: JsonRuleContext, json_rule: JsonRule) -> str:
    """Get a UEI from an application's organization

    If the application does not have an organization,
    defaults to a static one representing an individual
    like Grants.gov did.
    """
    organization = context.application_form.application.organization
    if organization is None:
        return INDIVIDUAL_UEI

    # This shouldn't happen during our pilot as all orgs should be created
    # from sam.gov entity data in the first place, but just as a safety net
    if organization.sam_gov_entity is None:
        logger.error(
            "Organization does not have a sam.gov entity, cannot determine UEI",
            extra={"organization_id": organization.organization_id},
        )
        return INDIVIDUAL_UEI

    return organization.sam_gov_entity.uei


def _get_competition_assistance_listing(
    context: JsonRuleContext,
) -> OpportunityAssistanceListing | None:
    """Get the assistance listing to use for pre-population.

    Competitions migrated from the legacy system can have a null
    opportunity_assistance_listing even though their opportunity has a
    listing - this happens when the specific CFDA record linking the
    competition to the listing had no program title in the legacy system,
    so it was never transformed into an OpportunityAssistanceListing (see
    transform_competition.py). In that case, fall back to the opportunity's
    listing when it's unambiguous (exactly one).
    """
    competition = context.application_form.application.competition

    if competition.opportunity_assistance_listing is not None:
        return competition.opportunity_assistance_listing

    opportunity_assistance_listings = context.opportunity.opportunity_assistance_listings
    if len(opportunity_assistance_listings) == 1:
        return opportunity_assistance_listings[0]

    return None


def get_assistance_listing_number(context: JsonRuleContext, json_rule: JsonRule) -> str | None:
    """Get the assistance listing number attached to the competition"""
    assistance_listing = _get_competition_assistance_listing(context)

    # These can be null, not every competition has an assistance listing number attached
    if assistance_listing is None:
        return None

    return assistance_listing.assistance_listing_number


def get_assistance_listing_program_title(
    context: JsonRuleContext, json_rule: JsonRule
) -> str | None:
    """Get the assistance listing program title attached to the competition"""
    assistance_listing = _get_competition_assistance_listing(context)

    # These can be null, not every competition has an assistance listing number attached
    if assistance_listing is None:
        return None

    return assistance_listing.program_title


def get_public_competition_id(context: JsonRuleContext, json_rule: JsonRule) -> str | None:
    """Get the public competition ID from the competition"""
    competition = context.application_form.application.competition
    return competition.public_competition_id


def get_competition_title(context: JsonRuleContext, json_rule: JsonRule) -> str | None:
    """Get the competition title from the competition"""
    competition = context.application_form.application.competition
    return competition.competition_title


def get_signature(context: JsonRuleContext, json_rule: JsonRule) -> str | None:
    """Get the signature of the user submitting the application

    Signatures occur during the POST_PROCESSING of application submissions.

    If the submitting user has an associated email, we will sign with that, otherwise
    log that we signed with the unknown value.
    """
    application = context.application_form.application
    if application.submitted_by_user and application.submitted_by_user.email:
        return application.submitted_by_user.email
    return UNKNOWN_VALUE


def sum_monetary_values(context: JsonRuleContext, json_rule: JsonRule) -> str:
    """Sum monetary amounts based on configuration

    The rule schema for this needs to specify a set of fields
    that can be defined as either absolute paths or relative paths.
    Either can contain arrays ([*] or [1] on path params), if [*]
    is in a path, all values within that array will be summed.

    Value returned is a string of format "0.00" with two decimal points.

    If no values are fetched, "0.00" will be returned.
    """
    fields = json_rule.rule.get("fields", [])
    values = get_field_values(context.json_data, fields, json_rule.path)

    result = ZERO_DECIMAL
    for value in values:
        if value is None:
            continue

        # If a field cannot be converted to a monetary amount, we just
        # won't add it to the amount. These fields should have validation
        # on them that would flag it to a user.
        # For example, if a set of fields were 1.00, 2.00, "hello", and 3.00
        # we'd still want to produce "6.00" from this function as that seems
        # the most intuitive to a user.
        try:
            monetary_value = convert_monetary_field(value)
        except ValueError:
            logger.info("Cannot convert monetary amount entered", extra=json_rule.get_log_context())
            continue
        result += monetary_value

    # Quantize will make the value always contain 2 values after the decimal.
    # Because our validation of monetary fields limits them to 2 decimals
    # this only matters when a user enters something that would be flagged
    # for a validation issue anyways, but at least this maintains consistency.
    return str(quantize_decimal(result))


def _get_single_field_value(context: JsonRuleContext, json_rule: JsonRule, config_key: str) -> Any:
    """Resolve a single value for a configured path on a rule.

    The path is fetched the same way as sum_monetary's fields (absolute or
    relative paths supported). A configured path is expected to point at a
    single scalar value, so if it is missing we return None and if it happens
    to resolve to multiple values we only use the first.
    """
    path = json_rule.rule.get(config_key)
    if path is None:
        raise ValueError(f"multiply_by_percentage requires a '{config_key}' path")

    values = get_field_values(context.json_data, [path], json_rule.path)
    if not values:
        return None
    return values[0]


def multiply_by_percentage(context: JsonRuleContext, json_rule: JsonRule) -> str:
    """Multiply a monetary amount by a whole-number percentage.

    Config: ``{"amount": "<path>", "percentage": "<path>"}``, where amount is a
    monetary string and percentage is an integer 0-100 (the ``percentage``
    shared type). The percentage is whole-number, so N means N%: 1000 x 5 is
    "50.00", not "5000.00".

    Missing values are treated as zero; invalid data raises ValueError.
    """
    amount_value = _get_single_field_value(context, json_rule, "amount")
    percentage_value = _get_single_field_value(context, json_rule, "percentage")

    amount = convert_monetary_field(amount_value)
    percentage = _convert_percentage(percentage_value)

    result = amount * (percentage / Decimal(100))

    return str(quantize_decimal(result))


def _convert_percentage(value: Any) -> Decimal:
    """Convert a whole-number percentage to a Decimal. Raises ValueError if invalid.

    A missing value (None) is treated as 0. The value must be an integer (the
    percentage shared type stores 5 for 5%); booleans and other types are
    rejected since they are not valid percentages.
    """
    if value is None:
        return ZERO_DECIMAL

    # bool is a subclass of int, but True/False are not valid percentages.
    if isinstance(value, bool) or not isinstance(value, int):
        raise ValueError("Percentage must be a whole-number integer")

    return Decimal(value)


def subtract_monetary_values(context: JsonRuleContext, json_rule: JsonRule) -> str:
    """Subtract monetary amounts based on configuration

    Mirrors sum_monetary, but the first field is the minuend and every
    subsequent field is subtracted from it (fields ["a", "b", "c"] produces
    a - b - c). Each field is resolved the same way as sum_monetary.

    Value returned is a string of format "0.00" with two decimal points.
    """
    fields = json_rule.rule.get("fields", [])

    result = ZERO_DECIMAL
    for index, field in enumerate(fields):
        # Resolve each field on its own so a missing field keeps its position
        # (treated as 0.00) rather than collapsing the operands of the subtraction.
        field_total = ZERO_DECIMAL
        for value in get_field_values(context.json_data, [field], json_rule.path):
            if value is None:
                continue

            # If a field cannot be converted to a monetary amount, we just
            # won't include it in the amount. These fields should have validation
            # on them that would flag it to a user.
            try:
                field_total += convert_monetary_field(value)
            except ValueError:
                logger.info(
                    "Cannot convert monetary amount entered", extra=json_rule.get_log_context()
                )
                continue

        # Every subsequent field is subtracted from the first field.
        if index == 0:
            result += field_total
        else:
            result -= field_total

    # Make the value always contain 2 values after the decimal.
    return str(quantize_decimal(result))


population_func = Callable[[JsonRuleContext, JsonRule], Any]

# Read each prefill source value with the named rule of the same name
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


def build_sources(context: JsonRuleContext, json_rule: JsonRule) -> dict[str, Any]:
    """Return the prefill sources: ``common``, ``organization``, and ``opportunity``.
    Leave out None values, so the expression reads them as missing.
    """
    sources: dict[str, Any] = {"common": build_common(context.application_form)}
    for source, readers in SOURCE_READERS.items():
        values = {name: read(context, json_rule) for name, read in readers.items()}
        sources[source] = {name: value for name, value in values.items() if value is not None}
    return sources


def prefill(context: JsonRuleContext, json_rule: JsonRule) -> Any:
    """Evaluate the rule's expression against the form's sources (``build_sources``).

    When the expression gives no value, return the field's saved answer, so the field stays as
    it is: an answer the applicant typed, or a default from an earlier run. To clear the field
    instead, as ``expression`` rules do, return the result of ``evaluate_rule`` unchanged.
    """
    if context.sources is None:
        context.sources = build_sources(context, json_rule)
    value = evaluate_rule(context, json_rule, context.sources)
    if value is None:
        return get_nested_value(context.json_data, json_rule.path)
    return value


PRE_POPULATION_MAPPER: dict[str, population_func] = {
    "opportunity_number": get_opportunity_number,
    "opportunity_title": get_opportunity_title,
    "agency_name": get_agency_name,
    "uei": get_uei,
    "assistance_listing_number": get_assistance_listing_number,
    "assistance_listing_program_title": get_assistance_listing_program_title,
    "public_competition_id": get_public_competition_id,
    "competition_title": get_competition_title,
    "sum_monetary": sum_monetary_values,
    "multiply_by_percentage": multiply_by_percentage,
    "subtract_monetary": subtract_monetary_values,
    "expression": evaluate_expression,
    "prefill": prefill,
}

POST_POPULATION_MAPPER: dict[str, population_func] = {
    "current_date": get_current_date,
    "signature": get_signature,
}


def handle_field_population(
    context: JsonRuleContext, json_rule: JsonRule, mapper: dict[str, population_func]
) -> None:

    rule_code: str | None = json_rule.rule.get("rule", None)
    remove_null_fields = json_rule.rule.get("null_population", EXCLUDE_VALUE) == EXCLUDE_VALUE
    log_extra = context.get_log_context() | json_rule.get_log_context()

    # If the rule code isn't configured right, log a warning to alert us, but
    # we'll proceed onward and not break the endpoint.
    if rule_code is None:
        logger.warning("Rule code is null for configuration", extra=log_extra)
        return
    if rule_code not in mapper:
        logger.warning("Rule code does not have a defined mapper", extra=log_extra)
        return

    rule_func = mapper[rule_code]
    try:
        value = rule_func(context, json_rule)
        context.json_data = populate_nested_value(
            context.json_data, json_rule.path, value, remove_null_fields=remove_null_fields
        )
    except ValueError:
        # If a value error occurred, something unexpected happened with the data/config
        # we don't want to fail, so instead we'll proceed on. This will only be blocking
        # if the field is required for validation (logging an exception should alert us)
        logger.exception("Failed to handle field population", extra=log_extra)
