"""Revalidate the forms in an application that prefill from a form that changed."""

from src.db.models.competition_models import ApplicationForm
from src.services.applications.application_validation import (
    ApplicationAction,
    validate_application_form,
)


def revalidate_dependent_forms(application_form: ApplicationForm) -> None:
    """Rerun pre-population and validation on the other forms in the application that list
    ``application_form`` in ``prefill_sources``. Copy the answers that changed into the
    corresponding prefilled fields, and recalculate each form's status from the result."""
    for dependent_form in _dependent_application_forms(application_form):
        validate_application_form(dependent_form, ApplicationAction.MODIFY)


def _dependent_application_forms(application_form: ApplicationForm) -> list[ApplicationForm]:
    """Return the other forms in the application that list this form in ``prefill_sources``."""
    return [
        other
        for other in application_form.application.application_forms
        if other is not application_form
        and application_form.form_id in (other.form.prefill_sources or [])
    ]
