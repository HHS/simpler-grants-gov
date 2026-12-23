"""Revalidate the forms in an application that prefill from a form that changed."""

from src.db.models.competition_models import ApplicationForm
from src.form_schema.rule_processing.json_rule_context import JsonRuleConfig, JsonRuleContext
from src.form_schema.rule_processing.json_rule_processor import process_rule_schema_for_context
from src.services.applications.application_validation import (
    ApplicationAction,
    validate_application_form,
)

# Run pre-population only, to check whether a dependent form's answers change
PRE_POPULATION_ONLY_CONFIG = JsonRuleConfig(
    do_pre_population=True, do_post_population=False, do_field_validation=False
)


def revalidate_dependent_forms(application_form: ApplicationForm) -> None:
    """Rerun pre-population and validation on the other forms in the application that list
    ``application_form`` in ``prefill_sources``. Copy the answers that changed into the
    corresponding prefilled fields, and recalculate each form's status from the result.

    Skip validation on a form whose answers pre-population doesn't change. Its errors and status
    depend only on its own answers and on which source forms the application contains.
    """
    for dependent_form in _dependent_application_forms(application_form):
        if _pre_population_changes_answers(dependent_form):
            validate_application_form(dependent_form, ApplicationAction.MODIFY)


def _dependent_application_forms(application_form: ApplicationForm) -> list[ApplicationForm]:
    """Return the other forms in the application that list this form in ``prefill_sources``."""
    return [
        other
        for other in application_form.application.application_forms
        if other is not application_form
        and application_form.form_id in (other.form.prefill_sources or [])
    ]


def _pre_population_changes_answers(application_form: ApplicationForm) -> bool:
    """Return whether pre-population changes the form's ``application_response``."""
    context = JsonRuleContext(application_form, config=PRE_POPULATION_ONLY_CONFIG)
    process_rule_schema_for_context(context)
    return context.json_data != application_form.application_response
