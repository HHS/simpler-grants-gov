import logging
from uuid import UUID

from sqlalchemy import select

import src.adapters.db as db
from src.api.response import ValidationErrorDetail
from src.api.route_utils import raise_flask_error
from src.auth.endpoint_access_util import check_user_access
from src.constants.lookup_constants import ApplicationAuditEvent, Privilege, SubmissionIssue
from src.db.models.competition_models import ApplicationForm, CompetitionForm
from src.db.models.user_models import User
from src.form_schema.rule_processing.json_rule_expression import dependent_application_forms
from src.services.applications.application_audit import add_audit_event
from src.services.applications.application_validation import (
    ApplicationAction,
    validate_application_form,
    validate_application_in_progress,
)
from src.services.applications.get_application import get_application
from src.services.applications.process_application_attachment_changes import (
    process_application_attachment_changes,
)

logger = logging.getLogger(__name__)


def update_application_form(
    db_session: db.Session,
    application_id: UUID,
    form_id: UUID,
    user: User,
    application_response: dict | None = None,
    is_included_in_submission: bool | None = None,
) -> tuple[ApplicationForm, list[ValidationErrorDetail]]:
    """
    Update an application form response and/or inclusion status.

    Args:
        db_session: Database session
        application_id: UUID of the application
        form_id: UUID of the form
        user: User attempting to update the application form
        application_response: The form response data (optional for inclusion-only updates)
        is_included_in_submission: Whether this form should be included in submission

    Returns:
        Tuple of (ApplicationForm, warnings list)

    Raises:
        Flask error with 404 status if application or form doesn't exist
        Flask error with 403 status if user is not authorized to access the application
        Flask error with 400 status if neither application_response nor is_included_in_submission provided
    """
    # Validate that at least one update is being made
    if application_response is None and is_included_in_submission is None:
        logger.info(
            "Neither application_response nor is_included_in_submission provided",
            extra={"submission_issue": SubmissionIssue.NO_UPDATE_DATA_PROVIDED},
        )
        raise_flask_error(
            400,
            "Either application_response or is_included_in_submission must be provided",
        )

    # Check if application exists
    application = get_application(db_session, application_id, user)

    # Check privileges
    check_user_access(
        db_session,
        user,
        {Privilege.MODIFY_APPLICATION},
        application,
    )

    # Validate the application is in progress and can be modified
    validate_application_in_progress(application, ApplicationAction.MODIFY)

    # Check if form exists and is attached to the competition
    competition_form = db_session.execute(
        select(CompetitionForm).where(
            CompetitionForm.competition_id == application.competition_id,
            CompetitionForm.form_id == form_id,
        )
    ).scalar_one_or_none()

    if not competition_form:
        logger.info(
            "Form not found or not attached to competition",
            extra={"submission_issue": SubmissionIssue.FORM_NOT_FOUND_OR_NOT_ATTACHED},
        )
        raise_flask_error(
            404,
            f"Form with ID {form_id} not found or not attached to this application's competition",
        )

    # Find existing application form or create a new one
    application_form = db_session.execute(
        select(ApplicationForm).where(
            ApplicationForm.application_id == application_id,
            ApplicationForm.competition_form_id == competition_form.competition_form_id,
        )
    ).scalar_one_or_none()

    # Capture the previous response before overwriting so we can diff attachments
    old_application_response: dict = {}

    if application_form:
        # Update existing application form
        if application_response is not None:
            old_application_response = application_form.application_response or {}
            application_form.application_response = application_response
        if is_included_in_submission is not None:
            application_form.is_included_in_submission = is_included_in_submission
    else:
        # Create new application form (requires application_response)
        if application_response is None:
            logger.info(
                "Application form not found and no response data provided",
                extra={"submission_issue": SubmissionIssue.APPLICATION_FORM_NOT_FOUND_NO_RESPONSE},
            )
            raise_flask_error(
                404,
                f"Application form not found for application {application_id} and form {form_id}",
            )

        application_form = ApplicationForm(
            application=application,
            competition_form=competition_form,
            application_response=application_response,
            is_included_in_submission=is_included_in_submission,
        )
        db_session.add(application_form)

    # Get a list of validation warnings (also sets form status)
    # Always validate because inclusion status affects validation requirements
    warnings = validate_application_form(application_form, ApplicationAction.MODIFY)

    # Rerun pre-population and validation on the forms that prefill from this one, so their
    # copied answers and status match the saved answers.
    if application_response is not None:
        for dependent_form in dependent_application_forms(application_form):
            validate_application_form(dependent_form, ApplicationAction.MODIFY)

    operation_type = []
    if application_response is not None:
        operation_type.append("form response")
    if is_included_in_submission is not None:
        operation_type.append("inclusion status")

    logger.info(
        f"Updated application {' and '.join(operation_type)}",
        extra={
            "application_id": str(application_id),
            "form_id": str(form_id),
            "warning_count": len(warnings),
            "application_form_status": application_form.application_form_status,  # type: ignore[attr-defined]
            "is_required": competition_form.is_required,
        },
    )

    add_audit_event(
        db_session=db_session,
        application=application,
        user=user,
        audit_event=ApplicationAuditEvent.FORM_UPDATED,
        target_application_form=application_form,
    )

    # When the form response changes, diff the attachment fields to audit
    # attachments that were added or deleted as part of this save.
    if application_response is not None:
        process_application_attachment_changes(
            db_session=db_session,
            application=application,
            form=competition_form.form,
            user=user,
            old_application_response=old_application_response,
            new_application_response=application_response,
        )

    return application_form, warnings
