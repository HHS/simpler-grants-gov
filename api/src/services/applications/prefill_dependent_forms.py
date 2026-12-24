"""Prefill the forms in an application that copy answers from a form that changed."""

from src.db.models.competition_models import ApplicationForm
from src.form_schema.rule_processing.json_rule_context import JsonRuleConfig, JsonRuleContext
from src.form_schema.rule_processing.json_rule_processor import process_rule_schema_for_context

PRE_POPULATION_ONLY_CONFIG = JsonRuleConfig(
    do_pre_population=True, do_post_population=False, do_field_validation=False
)


def prefill_dependent_forms(application_form: ApplicationForm) -> None:
    """Rerun pre-population on the other forms in the application that list
    ``application_form`` in ``prefill_sources``, and store the answers that change.

    Skip validation on those forms. The save response returns only ``application_form``'s
    status, and fetching or submitting the application validates every form again.
    """
    for dependent_form in _dependent_application_forms(application_form):
        context = JsonRuleContext(dependent_form, config=PRE_POPULATION_ONLY_CONFIG)
        process_rule_schema_for_context(context)
        if context.json_data != dependent_form.application_response:
            dependent_form.application_response = context.json_data


def _dependent_application_forms(application_form: ApplicationForm) -> list[ApplicationForm]:
    """Return the other forms in the application that list this form in ``prefill_sources``."""
    return [
        other
        for other in application_form.application.application_forms
        if other is not application_form
        and application_form.form_id in (other.form.prefill_sources or [])
    ]
