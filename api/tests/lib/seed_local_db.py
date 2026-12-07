import dataclasses
import logging
import uuid
from datetime import timedelta

import click
from sqlalchemy import select

import src.adapters.db as db
import src.logs
import src.util.datetime_util as datetime_util
import tests.src.db.models.factories as factories
from src.adapters.db import PostgresDBClient
from src.constants.lookup_constants import CompetitionOpenToApplicant
from src.db.models.agency_models import Agency
from src.db.models.competition_models import Competition, CompetitionForm, Form, FormInstruction
from src.db.models.opportunity_models import Opportunity
from src.form_schema.forms import (
    get_active_forms,
    get_forms_for_all_forms_competition,
    init_form_registry,
)
from src.task.opportunities.build_automatic_opportunities import (
    PREFILL_COVER_SHEETS,
    forms_that_prefill_from,
)
from src.util.local import error_if_not_local
from tests.lib.seed_agencies import _build_agencies
from tests.lib.seed_agencies_and_users import _build_agencies_and_users
from tests.lib.seed_data_utils import CompetitionContainer
from tests.lib.seed_e2e import _build_users_and_tokens
from tests.lib.seed_orgs_and_users import _build_organizations_and_users, create_internal_users


def fetch_competition(db_session, competition_id):
    return db_session.scalar(
        select(Competition).where(Competition.competition_id == competition_id)
    )


logger = logging.getLogger(__name__)


@dataclasses.dataclass
class SeedConfig:
    iterations: int
    cover_all_agencies: bool

    seed_agencies: bool
    seed_opportunities: bool
    seed_forms: bool
    seed_users: bool
    seed_e2e: bool


def _build_opportunities(
    db_session: db.Session, iterations: int, cover_all_agencies: bool = True
) -> None:
    # Just create a variety of opportunities for local testing
    # we can eventually look into creating more specific scenarios
    for i in range(iterations):
        logger.info(f"Creating opportunity batch number {i}")
        # Create a few opportunities in various scenarios
        factories.OpportunityFactory.create_batch(size=5, is_forecasted_summary=True)
        factories.OpportunityFactory.create_batch(
            size=5, is_posted_summary=True, has_attachments=True
        )
        factories.OpportunityFactory.create_batch(
            size=2, is_posted_summary=True, has_attachment_with_duplicate_filename=True
        )
        factories.OpportunityFactory.create_batch(size=5, is_closed_summary=True)
        factories.OpportunityFactory.create_batch(size=5, is_archived_non_forecast_summary=True)
        factories.OpportunityFactory.create_batch(size=5, is_archived_forecast_summary=True)
        factories.OpportunityFactory.create_batch(size=5, no_current_summary=True)
        factories.OpportunityFactory.create_batch(
            size=2, is_posted_summary=True, has_long_descriptions=True
        )
        factories.OpportunityFactory.create_batch(
            size=2, is_posted_summary=True, has_long_descriptions=True, has_attachments=True
        )
        factories.OpportunityFactory.create_batch(
            size=2, agency_code="CLOSED", is_closed_summary=True
        )
        factories.OpportunityFactory.create_batch(
            size=2, agency_code="ARCHIVED", is_archived_non_forecast_summary=True
        )

        # hardcoded id for e2e usage
        # Check if it already exists before creating to allow running seed multiple times
        e2e_opportunity_id = uuid.UUID("6a483cd8-9169-418a-8dfb-60fa6e6f51e5")
        existing_e2e_opportunity = db_session.get(Opportunity, e2e_opportunity_id)

        if not existing_e2e_opportunity:
            factories.OpportunityFactory.create(
                has_long_descriptions=True, opportunity_id=e2e_opportunity_id
            )

        # generate a few opportunities with mostly null values
        all_null_opportunities = factories.OpportunityFactory.create_batch(
            size=5, all_fields_null=True
        )
        for all_null_opportunity in all_null_opportunities:
            summary = factories.OpportunitySummaryFactory.create(
                # We  set post_date to something so that running the set-current-opportunities logic
                # won't get rid of it for having a null post date
                all_fields_null=True,
                opportunity=all_null_opportunity,
                post_date=datetime_util.get_now_us_eastern_date(),
            )
            factories.CurrentOpportunitySummaryFactory.create(
                opportunity=all_null_opportunity, opportunity_summary=summary
            )
    if cover_all_agencies:
        agencies = factories.CustomProvider.AGENCIES
        agencies_with_opp = (
            db_session.execute(
                select(Opportunity.agency_code).where(Opportunity.agency_code.in_(agencies))
            )
            .scalars()
            .all()
        )

        for agency in agencies:
            if agency not in agencies_with_opp:
                factories.OpportunityFactory.create(agency_code=agency)

    # create a few Assistance Listing records
    factories.AssistanceListingFactory.create_batch(size=5)

    # Create SGM opportunities with various statuses for testing status badges
    # These opportunities have is_simpler_grants_opportunity=True to distinguish them from Grants.gov ones
    # Available status badges: Draft (is_draft=True), Open/Posted, Forecasted, Closed, Archived
    # Note: Both SGM and Grants.gov opportunities show their actual status
    logger.info("Creating SGM opportunities with various statuses")

    # Draft SGM opportunities
    factories.OpportunityFactory.create_batch(
        size=3,
        is_simpler_grants_opportunity=True,
        is_draft=True,
        agency_code="USAID-ETH",
    )

    # Posted SGM opportunities
    factories.OpportunityFactory.create_batch(
        size=2,
        is_simpler_grants_opportunity=True,
        is_draft=False,
        is_posted_summary=True,
        agency_code="USAID-ETH",
    )

    # Forecasted SGM opportunities
    factories.OpportunityFactory.create_batch(
        size=2,
        is_simpler_grants_opportunity=True,
        is_draft=False,
        is_forecasted_summary=True,
        agency_code="USAID-SAF",
    )

    # Closed SGM opportunities
    factories.OpportunityFactory.create_batch(
        size=2,
        is_simpler_grants_opportunity=True,
        is_draft=False,
        is_closed_summary=True,
        agency_code="USAID-SAF",
    )

    # Archived SGM opportunities
    factories.OpportunityFactory.create_batch(
        size=2,
        is_simpler_grants_opportunity=True,
        is_draft=False,
        is_archived_non_forecast_summary=True,
        agency_code="USAID-ETH",
    )

    # IDs are hardcoded to de-duplicate multiple seeding runs
    sort_traits = (
        # Opportunities to test title sorting
        ("426e700e-e51d-40c4-9b8c-46ee9637899c", "has_lower_a_title"),
        ("f9596e02-573e-4eb9-9045-200b96d87e6c", "has_upper_a_title"),
        ("abaa120c-30a4-467e-9439-5104d4376c94", "has_lower_z_title"),
        ("4de5fe15-0882-458c-818d-e6540abbf502", "has_upper_z_title"),
        ("8105ed3a-5cc4-48fd-a8bd-54bef17f3592", "has_lower_accented_a_title"),
        ("2ac6521c-4999-4752-a0ec-edc2ab670692", "has_upper_accented_a_title"),
        # Opportunities to test award floor sorting
        ("ab46ea40-2f49-4059-8ad5-a9eebcb50251", "has_nonzero_award_floor"),
        ("840e05ff-087d-4bc4-b68b-a8d935e3645a", "has_zero_award_floor"),
        ("71f71c3d-95d3-4641-8772-cbe806655479", "has_null_award_floor"),
        # Opportunities to test award ceiling sorting
        ("3acae453-3753-4ad2-a94f-616ae94c9e62", "has_nonzero_award_ceiling"),
        ("1fa0d25b-5669-4ec3-aaa9-67c63fb7aef6", "has_zero_award_ceiling"),
        ("9e4f2be9-2912-41bd-87ec-52120985b616", "has_null_award_ceiling"),
    )
    for id_str, trait in sort_traits:
        opportunity_id = uuid.UUID(id_str)
        if db_session.get(Opportunity, opportunity_id) is None:
            factories.OpportunityFactory.create(opportunity_id=opportunity_id, **{trait: True})

    logger.info("Finished creating opportunities")


def _build_forms(db_session: db.Session) -> dict[str, Form]:
    """Seed form instructions and return in-memory form objects from the registry.

    The form table has been dropped — forms live in the in-memory registry only.
    We still need to seed FormInstruction rows for forms that have instructions
    so that S3 files exist for local dev.
    """
    logger.info("Rebuilding forms")

    active_forms = get_active_forms()
    forms = {}

    existing_form_instruction_ids = set(
        db_session.execute(select(FormInstruction.form_instruction_id)).scalars()
    )
    for form in active_forms:
        # We can't use our merge approach here because
        # we want the factory to create a file on s3
        # and that requires we run create and not build
        form_instruction_id = form.form_instruction_id
        if (
            form_instruction_id is not None
            and form_instruction_id not in existing_form_instruction_ids
        ):
            # Note that we make these text files as generating valid PDFs is surprisingly complex.
            factories.FormInstructionFactory.create(
                form_instruction_id=form.form_instruction_id,
                file_name=f"{form.short_form_name}.txt",
            )

        forms[form.short_form_name] = form

    return forms


def _build_pilot_competition(forms: dict[str, Form]) -> None:
    logger.info("Creating an opportunity setup like our pilot")
    pilot_competition = factories.CompetitionFactory.create(
        opportunity__opportunity_title="Local Pilot-equivalent Opportunity",
        competition_forms=[],
        with_instruction=True,
    )

    factories.CompetitionFormFactory.create(
        competition=pilot_competition, form=forms["SF424_4_0"], is_required=True
    )

    factories.CompetitionFormFactory.create(
        competition=pilot_competition, form=forms["SF424A"], is_required=True
    )

    factories.CompetitionFormFactory.create(
        competition=pilot_competition, form=forms["Project_AbstractSummary_2_0"], is_required=True
    )

    factories.CompetitionFormFactory.create(
        competition=pilot_competition,
        form=forms["ProjectNarrativeAttachments_1_2"],
        is_required=True,
    )

    factories.CompetitionFormFactory.create(
        competition=pilot_competition,
        form=forms["BudgetNarrativeAttachments_1_2"],
        is_required=True,
    )

    factories.CompetitionFormFactory.create(
        competition=pilot_competition, form=forms["SF424B"], is_required=True
    )

    factories.CompetitionFormFactory.create(
        competition=pilot_competition, form=forms["SFLLL_2_0"], is_required=False
    )

    logger.info(
        f"Created a pilot-like opportunity - http://localhost:3000/opportunity/{pilot_competition.opportunity_id}"
    )


def _build_individual_only_competition(forms: dict[str, Form]) -> None:
    logger.info("Creating an individual only opportunity")
    individual_only_competition = factories.CompetitionFactory.create(
        opportunity__opportunity_title="Local Individual Only Opportunity",
        competition_forms=[],
        open_to_applicants=[CompetitionOpenToApplicant.INDIVIDUAL],
        with_instruction=True,
    )

    factories.CompetitionFormFactory.create(
        competition=individual_only_competition, form=forms["CD511"], is_required=True
    )

    logger.info(
        f"Created an individual only opportunity - http://localhost:3000/opportunity/{individual_only_competition.opportunity_id}"
    )


def _build_organization_only_competition(forms: dict[str, Form]) -> None:
    logger.info("Creating an organization only opportunity")
    organization_only_competition = factories.CompetitionFactory.create(
        opportunity__opportunity_title="Local Organization Only Opportunity",
        competition_forms=[],
        open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
        with_instruction=True,
    )

    factories.CompetitionFormFactory.create(
        competition=organization_only_competition, form=forms["CD511"], is_required=True
    )

    logger.info(
        f"Created an organization only opportunity - http://localhost:3000/opportunity/{organization_only_competition.opportunity_id}"
    )


def _build_competition_for_form(form: Form) -> Competition:
    competition = factories.CompetitionFactory.create(
        opportunity__opportunity_title=f"Test Opportunity for {form.short_form_name} {form.form_version}",
        competition_forms=[],
        with_instruction=True,
    )
    factories.CompetitionFormFactory.create(competition=competition, form=form, is_required=False)

    logger.info(
        f"Created a competition for form '{form.short_form_name} {form.form_version}' - http://localhost:3000/opportunity/{competition.opportunity_id}"
    )

    return competition


def _build_static_competition_with_all_forms(
    db_session: db.Session,
    forms: list[Form],
    static_opportunity_id: uuid.UUID,
    static_competition_id: uuid.UUID,
) -> Competition:
    competition = db_session.execute(
        select(Competition).where(Competition.competition_id == static_competition_id)
    ).scalar_one_or_none()

    # If the static competition doesn't yet exist, create it.
    if competition is None:
        competition = factories.CompetitionFactory.create(
            competition_id=static_competition_id,
            opportunity__opportunity_id=static_opportunity_id,
            opportunity__opportunity_title="STATIC Opportunity with ALL forms",
            competition_forms=[],
            with_instruction=True,
            # Set the close date way in the future
            closing_date=datetime_util.get_now_us_eastern_date() + timedelta(days=365),
        )
        forms_to_add = forms
    else:
        # If the static competition already exists
        # we want whatever forms might have been
        # created since the competition was setup initially
        forms_to_add = []

        existing_form_ids = [c.form_id for c in competition.competition_forms]

        for form in forms:
            if form.form_id not in existing_form_ids:
                forms_to_add.append(form)

    for form in forms_to_add:
        logger.info(f"Adding form {form.form_name} to static competition")
        factories.CompetitionFormFactory.create(
            competition=competition, form=form, is_required=False
        )

    logger.info(
        f"Created/updated a static competition with ALL forms' - http://localhost:3000/opportunity/{competition.opportunity_id}"
    )
    # Refresh the competition so any forms we just added
    # get added to the object
    db_session.refresh(competition)
    return competition


def _build_competition_with_all_forms(forms: list[Form]) -> Competition:
    competition = factories.CompetitionFactory.create(
        opportunity__opportunity_title="Test Opportunity with ALL forms",
        competition_forms=[],
        with_instruction=True,
    )

    for form in forms:
        factories.CompetitionFormFactory.create(
            competition=competition, form=form, is_required=False
        )

    logger.info(
        f"Created a competition with ALL forms' - http://localhost:3000/opportunity/{competition.opportunity_id}"
    )

    return competition


def _build_seeded_competition_for_form(
    db_session: db.Session,
    form: Form,
    *,
    opportunity_id: uuid.UUID,
    opportunity_number: str,
    opportunity_title: str,
    competition_id: uuid.UUID,
    competition_title: str,
    is_required: bool = False,
    open_to_applicants: list[CompetitionOpenToApplicant] | None = None,
) -> Competition:

    if open_to_applicants is None:
        open_to_applicants = [
            CompetitionOpenToApplicant.INDIVIDUAL,
            CompetitionOpenToApplicant.ORGANIZATION,
        ]

    competition = fetch_competition(db_session, competition_id)

    if not competition:
        competition = factories.CompetitionFactory.create(
            competition_id=competition_id,
            opportunity__opportunity_id=opportunity_id,
            opportunity__opportunity_number=opportunity_number,
            opportunity__opportunity_title=opportunity_title,
            competition_title=competition_title,
            competition_forms=[],
            open_to_applicants=open_to_applicants,
            with_instruction=True,
        )

    if not does_competition_form_exist(
        db_session,
        competition.competition_id,
        form.form_id,
    ):
        factories.CompetitionFormFactory.create(
            competition=competition,
            form=form,
            is_required=is_required,
        )

    logger.info(
        f"Created seeded competition '{competition_title}' "
        f"for opportunity '{opportunity_number}'"
    )

    return competition


# Build custom competitions 8037 for testing 7953
def does_competition_form_exist(db_session, competition_id, form_id):
    return (
        db_session.scalar(
            select(CompetitionForm).where(
                CompetitionForm.competition_id == competition_id,
                CompetitionForm.form_id == form_id,
            )
        )
        is not None
    )


def does_opportunity_exist(db_session: db.Session, opportunity_id: uuid.UUID) -> bool:
    opportunity = db_session.get(Opportunity, opportunity_id)
    return opportunity is not None


def _build_custom_test_competitions(forms: dict[str, Form]) -> None:
    logger.info(
        "Creating custom test opportunities and competitions for Apply Happy Path scenarios"
    )
    # Static UUIDs for each opportunity and competition
    uuid_map = {
        "TEST-APPLY-ORG-IND-ON01": uuid.UUID("f7a1c2b3-4d5e-6789-8abc-1234567890ab"),
        "TEST-APPLY-ORG-IND-CT01": uuid.UUID("a2b3c4d5-6e7f-8901-9bcd-2345678901bc"),
        "TEST-APPLY-ORG-ON01": uuid.UUID("b3c4d5e6-7f80-9012-abcd-3456789012cd"),
        "TEST-APPLY-ORG-CT01": uuid.UUID("c4d5e6f7-8091-0123-bcde-4567890123de"),
        "TEST-APPLY-IND-ON01": uuid.UUID("d5e6f7a8-0912-1234-cdef-5678901234ef"),
        "TEST-APPLY-IND-CT01": uuid.UUID("e6f7a8b9-1023-2345-def0-6789012345f0"),
    }

    db_session = factories._db_session

    both_competition = fetch_competition(db_session, uuid_map["TEST-APPLY-ORG-IND-CT01"])
    if not both_competition:
        both_competition = factories.CompetitionFactory.create(
            competition_id=uuid_map["TEST-APPLY-ORG-IND-CT01"],
            opportunity__opportunity_id=uuid_map["TEST-APPLY-ORG-IND-ON01"],
            opportunity__opportunity_title="TEST-APPLY-ORG-IND-OT01",
            opportunity__opportunity_number="TEST-APPLY-ORG-IND-ON01",
            competition_title="TEST-APPLY-ORG-IND-CT01",
            competition_forms=[],
            open_to_applicants=[
                CompetitionOpenToApplicant.ORGANIZATION,
                CompetitionOpenToApplicant.INDIVIDUAL,
            ],
            with_instruction=True,
        )

    org_competition = fetch_competition(db_session, uuid_map["TEST-APPLY-ORG-CT01"])
    if not org_competition:
        org_competition = factories.CompetitionFactory.create(
            competition_id=uuid_map["TEST-APPLY-ORG-CT01"],
            opportunity__opportunity_id=uuid_map["TEST-APPLY-ORG-ON01"],
            opportunity__opportunity_title="TEST-APPLY-ORG-OT01",
            opportunity__opportunity_number="TEST-APPLY-ORG-ON01",
            competition_title="TEST-APPLY-ORG-CT01",
            competition_forms=[],
            open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
            with_instruction=True,
        )

    ind_competition = fetch_competition(db_session, uuid_map["TEST-APPLY-IND-CT01"])
    if not ind_competition:
        ind_competition = factories.CompetitionFactory.create(
            competition_id=uuid_map["TEST-APPLY-IND-CT01"],
            opportunity__opportunity_id=uuid_map["TEST-APPLY-IND-ON01"],
            opportunity__opportunity_title="TEST-APPLY-IND-OT01",
            opportunity__opportunity_number="TEST-APPLY-IND-ON01",
            competition_title="TEST-APPLY-IND-CT01",
            competition_forms=[],
            open_to_applicants=[CompetitionOpenToApplicant.INDIVIDUAL],
            with_instruction=True,
        )

    # Add forms to each competition
    for competition, opp_num, comp_title in [
        (both_competition, "TEST-APPLY-ORG-IND-ON01", "TEST-APPLY-ORG-IND-CT01"),
        (org_competition, "TEST-APPLY-ORG-ON01", "TEST-APPLY-ORG-CT01"),
        (ind_competition, "TEST-APPLY-IND-ON01", "TEST-APPLY-IND-CT01"),
    ]:
        # SF424B
        sf424b_form = forms["SF424B"]
        if not does_competition_form_exist(
            db_session, competition.competition_id, sf424b_form.form_id
        ):
            factories.CompetitionFormFactory.create(
                competition=competition, form=sf424b_form, is_required=True
            )
        # SFLLL_2_0
        sflll_form = forms["SFLLL_2_0"]
        if not does_competition_form_exist(
            db_session, competition.competition_id, sflll_form.form_id
        ):
            factories.CompetitionFormFactory.create(
                competition=competition, form=sflll_form, is_required=False
            )

        logger.info(
            f"Created Apply Happy Path competition '{comp_title}' for opportunity '{opp_num}' - http://localhost:3000/opportunity/{competition.opportunity_id}"
        )

    # Isolated scenario for testing Print Form
    _build_seeded_competition_for_form(
        db_session,
        forms["Project_AbstractSummary_2_0"],
        opportunity_id=uuid.UUID("f21dc67e-84d8-4e2b-ae3e-2d68f83957db"),
        opportunity_number="TEST-PRINT-ORG-IND-ON01",
        opportunity_title="TEST-PRINT-ORG-IND-OT01",
        competition_id=uuid.UUID("9e3b6fb9-85a7-4b71-9f8f-2ecb31d9e7f4"),
        competition_title="TEST-PRINT-ORG-IND-CT01",
        is_required=True,
        open_to_applicants=[
            CompetitionOpenToApplicant.INDIVIDUAL,
            CompetitionOpenToApplicant.ORGANIZATION,
        ],
    )

    # Isolated Forms testing competitions: one per form
    sgg_agency = db_session.scalar(select(Agency).where(Agency.agency_code == "SGG"))

    isolated_form_competitions = [
        # form names are abbreviated in opportunity number to be under the 40 char limit
        (
            "AttachmentForm_1_2_Generated",
            "E2E-ATTG",
            "Attachments (Generated)",
            "84fd9552-81fa-4765-a6f0-13ece83d68ab",
            "6a9a7a23-fb53-4660-9344-a071ce05ae84",
        ),
        (
            "AttachmentForm_1_2",
            "E2E-ATT",
            "ATTACHMENTFORM",
            "97ee34df-fd89-400d-b4d4-ac9c5c7f61c1",
            "10048c4d-a23d-418e-b807-6f545d7a7bd2",
        ),
        (
            "BudgetNarrativeAttachments_1_2",
            "E2E-BNA",
            "Budget Narrative Attachment Form",
            "caea0f33-b356-4fcd-aae3-c0244e11da1e",
            "83adc230-32da-4dee-9dd6-beb1dffac459",
        ),
        (
            "CD511",
            "E2E-CD511",
            "CD511",
            "5b890089-2bb2-4123-82cd-3d321ca62efe",
            "ca184e83-baf2-4212-af4e-d355cf144bf5",
        ),
        (
            "BudgetNarrativeAttachments_1_2_Generated",
            "E2E-BNAG",
            "Budget Narrative Attachment Form (Generated)",
            "c45674bf-a5e8-4f90-b098-ff5158f08c5e",
            "77e4216a-3a93-4882-8d63-c929ac6bbcea",
        ),
        (
            "AbstractAttachments_Generated",
            "E2E-EDAG",
            "ED Abstract Form",
            "ea981400-e64a-4d17-a337-5b26b15f43cd",
            "22f91559-1897-4f05-a153-8e86ac30c0a8",
        ),
        (
            "EPA4700_4",
            "E2E-EPA4700",
            "EPA Form 4700-4",
            "95f80b3b-c119-4a89-a50f-1b47b95a9191",
            "bd893d81-b8da-4f9b-ba18-f3c7b2fa9686",
        ),
        (
            "EPA_KeyContacts",
            "E2E-EPAKC",
            "EPA Key Contacts Form",
            "1cc0cbb3-cc2a-4c09-a001-ad1f2d9aa631",
            "165fad29-80d2-4c2d-b86b-1906fd68cf3f",
        ),
        (
            "EPA_KeyContacts_Generated",
            "E2E-EPAKCG",
            "EPA Key Contacts Form (Generated)",
            "b677779b-2081-4212-8f38-7781f43af676",
            "c28049b0-8cfb-452d-a300-b095d465be5b",
        ),
        (
            "GG_LobbyingForm",
            "E2E-GGLOB",
            "Grants.gov Lobbying Form",
            "552d5866-501a-40b6-b1ce-2efc7a2d3aa5",
            "bae608bd-56cf-4038-8436-02da6af72df8",
        ),
        (
            "Key_Contacts",
            "E2E-KC",
            "Key Contacts",
            "3f6a8c2e-9d41-4b7a-8e15-6a2f9c4d7b31",
            "7c9e2b4a-1f6d-4a83-95b2-3d8e6f1c9a47",
        ),
        (
            "Key_Contacts_Generated",
            "E2E-KCG",
            "Key Contacts (Generated)",
            "1954f7d4-9d41-4d52-b7fc-c97d28815a9b",
            "6eb15876-482c-499c-a8c5-e17588eae192",
        ),
        (
            "OtherNarrativeAttachments",
            "E2E-ONA",
            "Other Narrative Attachments",
            "717b7f78-52f2-49f9-b1b8-5d7118313d2a",
            "6098d8b0-8025-448e-a407-a0ac56d27d3e",
        ),
        (
            "OtherNarrativeAttachments_Generated",
            "E2E-ONAG",
            "Other Narrative Attachments (Generated)",
            "3675dfde-0c28-44aa-a733-b3ce88b29b3a",
            "94f65d58-4b76-4293-b62d-bd6687b5d335",
        ),
        (
            "Project_Abstract",
            "E2E-PABS",
            "Project Abstract",
            "d3081452-2cf8-4817-9abf-812e5d794485",
            "70238095-fbae-48c3-9007-83446416b18d",
        ),
        (
            "Project_Abstract_1_2_Generated",
            "E2E-PABSG",
            "Project Abstract (Generated)",
            "2e5d8bcd-bf18-449e-809c-15d21de7a22f",
            "951d1fed-700b-4aae-b7da-40e0dc41b1a0",
        ),
        (
            "NSF_DeviationAuthorization_Generated",
            "E2E-NSFDA",
            "NSF Deviation Authorization",
            "6d58e0cb-9b08-5732-b4a5-4df7f8cedfa7",
            "cb1415b3-e90c-5076-93f9-95f68c013935",
        ),
        (
            "NSF_SuggestedReviewers_Generated",
            "E2E-NSFSR",
            "NSF Suggested Reviewers",
            "97621d95-418a-4c00-96ab-3817c7dc7fe2",
            "5c51d2ad-d5ee-4d45-8811-f18b495e7bed",
        ),
        (
            "PHS398_ResearchPlan_5_0_Generated",
            "E2E-PHSRP",
            "PHS 398 Research Plan",
            "42e83601-97ac-5980-9fb1-577d2e1735f5",
            "ae3fb60e-5b11-4efd-bd16-147af489c769",
        ),
        (
            "PHS398_ResearchTrainingProgramPlan_5_0_Generated",
            "E2E-PRTG",
            "PHS 398 Research Training Program Plan",
            "1809b683-2b2f-4419-878f-ade5be1b9334",
            "c3494df9-130b-4e37-bd95-f172eaad3478",
        ),
        (
            "PHS398_CareerDevelopmentAwardSup_6_0_Generated",
            "E2E-PCDG",
            "PHS 398 Career Development Award Supplemental Form",
            "a0338d21-e63b-4b66-a40a-cc5a95a1e055",
            "ac033fd6-8d97-4823-858f-6fff5703926a",
        ),
        (
            "Project_AbstractSummary_2_0",
            "E2E-PABSS",
            "Project Abstract Summary",
            "e3bfbd7b-2205-46a8-9aa3-714f7e130958",
            "c6e468de-2911-494e-aa14-91b527a1f53e",
        ),
        (
            "Project_AbstractSummary_2_0_Generated",
            "E2E-PABSSG",
            "Project Abstract Summary (Generated)",
            "e7b1eeb7-968e-5ad7-a682-92bf4f6fe478",
            "3fdad41f-abbd-5b59-ad1e-54316e8637d2",
        ),
        (
            "ProjectNarrativeAttachments_1_2",
            "E2E-PNA",
            "Project Narrative Attachment Form",
            "6bdc2df3-6e51-4aea-89af-bade326feba1",
            "3219b68b-c3c5-41d8-b889-d75eafd014d5",
        ),
        (
            "ProjectNarrativeAttachments_1_2_Generated",
            "E2E-PNAG",
            "Project Narrative Attachment Form (Generated)",
            "3b41ad38-a4eb-43e2-b124-7ebf56b05b1a",
            "8eca966e-5029-4cf9-a4c0-c73618e89dd8",
        ),
        (
            "PerformanceSite",
            "E2E-PPSL",
            "Project Performance Site Location(s)",
            "8a30cbe2-f297-49b7-b996-fc22982a3eb5",
            "7fc52d4e-6efb-421d-8b0a-8c9e982f1e0f",
        ),
        (
            "PerformanceSite_Generated",
            "E2E-PPSLG",
            "Project Performance Site Location(s) (Generated)",
            "4b585a14-ab56-42c1-a01f-78eba5b93d97",
            "1123199e-23f8-4d7e-a6dc-d212e1f7ff6c",
        ),
        (
            "RR_KeyPerson_Generated",
            "E2E-RRKPG",
            "R&R Senior/Key Person Profile (Generated)",
            "17a8581a-779f-4199-a3f6-a2ffe7293dec",
            "e01467fd-70b7-4cd2-9fbc-1fc455b2ce93",
        ),
        (
            "RR_KeyPersonExpanded_Generated",
            "E2E-RRKPEG",
            "R&R Senior/Key Person Profile (Expanded) (Generated)",
            "60993a94-d03a-4fcd-a97d-59608282c1c4",
            "e789d45b-3123-4d32-a69b-c6883af7d370",
        ),
        (
            "NSF_KeyPersonExpanded_Generated",
            "E2E-NSFKPEG",
            "NSF Senior/Key Person Profile (Expanded) (Generated)",
            "7b0b7e69-0943-429e-b380-ebaf69985400",
            "9607f84f-ab9b-4d23-a5aa-d055318a5660",
        ),
        (
            "RR_OtherProjectInfo_1_4_Generated",
            "E2E-RROPIG",
            "Research And Related Other Project Information (Generated)",
            "a1da3b62-046e-5a6c-9125-eb9bfff1d65f",
            "623f1425-f5b4-5a35-974a-920ee4f5b7da",
        ),
        (
            "SBIR_STTR_Information_3_0_Generated",
            "E2E-SBIRG",
            "SBIR/STTR Information (Generated)",
            "d6310a13-d725-5af5-82b6-c1a3853b1a43",
            "79405b17-2a5c-51b2-933e-59dd6f93986b",
        ),
        (
            "RR_PersonalData_1_2_Generated",
            "E2E-RRPDG",
            "Research & Related Personal Data (Generated)",
            "34f51b1c-f338-569e-8df0-db9121de06b5",
            "48ca2c11-7d9a-5b25-9269-8d3eed3fe254",
        ),
        (
            "NASA_OtherProjectInformation_Generated",
            "E2E-NASAOPIG",
            "NASA Other Project Information (Generated)",
            "463a781d-99c5-40e8-aa6a-ab9422278d43",
            "b23da88f-b8a9-4ce9-bfaa-d2a948678277",
        ),
        (
            "Nasa_PIandAORSupplementalDataSheet_Generated",
            "E2E-NASAPIAORG",
            "NASA - PI and AOR Supplemental Data Sheet (Generated)",
            "17281277-7149-4a77-b13e-89fe7e2f344a",
            "6e013478-113e-468c-9069-de18e2c42437",
        ),
        (
            "SF424_Individual_Generated",
            "E2E-SF424INDG",
            "Application for Federal Domestic Assistance - Individual (Generated)",
            "9b289ebf-b283-4f99-8e52-2f5574b5d998",
            "f6727e55-70f7-416c-9da1-b6c4af0f8c76",
        ),
        (
            "RR_SF424_5_0_Generated",
            "E2E-SF424RRG",
            "Application for Federal Assistance (SF 424 R&R) (Generated)",
            "1000d30f-4679-4f47-851a-fb044fa63bd9",
            "f0b44b97-6a91-44a8-a62f-a9d33849c55e",
        ),
        (
            "RR_SF424_Multi_Project_Cover_4_0_Generated",
            "E2E-RRMPCG",
            "SF-424 R&R Multi-Project Cover (Generated)",
            "bcc362c8-9188-4362-b263-8b296a2a2b76",
            "70a20140-6daf-4394-b795-e409f1a628f2",
        ),
        (
            "NEH_Labor_Standards_Generated",
            "E2E-LABSTDG",
            "Assurances as to Labor Standards (Generated)",
            "aa3eeea0-a6e7-4780-9ebb-5f01bcefcc79",
            "704ab6a0-4464-4412-82d0-19e3195bceb0",
        ),
        (
            "FRA_Generated",
            "E2E-FRAF30G",
            "FRA F 30 (Generated)",
            "a7951eec-d268-4bb1-a34d-2caea9af2a44",
            "6ad90e61-a010-4a0a-a5e2-8f341b50179e",
        ),
        (
            "GG_LobbyingForm_Generated",
            "E2E-GGLOBG",
            "Grants.gov Lobbying Form (Generated)",
            "0813469f-c681-4071-b20c-841c75ab6d66",
            "846ad1d5-e1d0-4134-af49-59b6ccaac611",
        ),
        (
            "CD511_Generated",
            "E2E-CD511G",
            "CD511 Form (Generated)",
            "0d3a155f-9fc4-41d5-85a9-c930377e9f57",
            "4d315fd2-10a4-42dc-8ef2-dde4127f814a",
        ),
        (
            "AFRI_Project_Type_2_0_Generated",
            "E2E-AFRIG",
            "AFRI Project Type (Generated)",
            "87a35aac-ee64-4019-aca1-fdc598e7c1c4",
            "cf2ef4de-b800-420b-8a13-e881e2dc64b3",
        ),
        (
            "PHS_AssignmentRequestForm_4_0_Generated",
            "E2E-PHSARG",
            "PHS Assignment Request Form (Generated)",
            "c11b34b3-91c4-42a0-baa7-69ac6853a36d",
            "497011c5-f3ac-4313-8bef-8fe518c94b62",
        ),
        (
            "SupplementaryCoverSheetforNEHStateCouncils_Generated",
            "E2E-NEHSCG",
            "Supplementary Cover Sheet for NEH State Councils (Generated)",
            "739b71d0-fa82-428d-a449-b9f183482e3a",
            "9b998421-490b-4400-aadd-f073e1aa8d64",
        ),
        (
            "NIFA_Supplemental_Info_1_3_Generated",
            "E2E-NIFASIG",
            "NIFA Supplemental Information (Generated)",
            "9a155709-fb5b-4993-b46c-df800b4c4af8",
            "b5c17edb-f578-4916-9dd1-43125ff43789",
        ),
        (
            "NSF_CoverPage_2_3_Generated",
            "E2E-NSFCPG",
            "NSF Cover Page (Generated)",
            "5fd93971-e380-4eff-a833-037c8c1986e8",
            "1a94d224-8d30-4886-b7be-9d2826f08615",
        ),
        (
            "NEHInstitutionalProfile_Generated",
            "E2E-NEHIPG",
            "NEH Institutional Profile (Generated)",
            "e5a857cf-6514-40f6-919d-14a30be155db",
            "09fb6cb4-3006-41cc-b183-23dde0c5e6eb",
        ),
        (
            "ED_SF424_Supplement_4_1_Generated",
            "E2E-EDSUPG",
            "ED SF424 Supplement (Generated)",
            "f60a0521-5df2-43b8-b1d9-d2e80d922c90",
            "7256a860-7f19-4256-9185-c8cebc70f241",
        ),
        (
            "SF424_4_0",
            "E2E-SF424",
            "Application for Federal Assistance (SF-424)",
            "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
            "f0a1b2c3-d4e5-6789-0abc-def123456789",
        ),
        (
            "SF424_4_0_Generated",
            "E2E-SF424G",
            "Application for Federal Assistance (SF-424) (Generated)",
            "0e79ba36-1deb-4806-aef5-9c99d4514310",
            "4f322ebf-6c5a-4746-903a-cec4b82183b4",
        ),
        (
            "SF424_Short_3_0",
            "E2E-SF424SHORT",
            "SF-424 Short Organizational",
            "425c2ffe-6fbd-4852-ab72-b64467fe3df0",
            "e5a3d7f1-9c26-4b84-9a15-6d3f827a1b4e",
        ),
        (
            "SF424_Short_Generated",
            "E2E-SF424SHORTG",
            "SF-424 Short Organizational (Generated)",
            "349938c3-85b2-44ab-bd38-2c6ffc3d9b91",
            "eb8722d2-9581-4fe0-88d8-82d312202264",
        ),
        (
            "SF424_Mandatory_3_0_Generated",
            "E2E-SF424MANDATORYG",
            "SF424 Mandatory Form (Generated)",
            "a8350acc-77b5-448e-b78b-2fc0002a9c88",
            "af749b1e-8c46-48d7-bb1a-a0f59f3d1351",
        ),
        (
            "RRSF424_SF424B_Generated",
            "E2E-SF424BRRG",
            "Assurances for Non-Construction Programs (SF-424B - R & R) (Generated)",
            "44d8ef23-f7bb-4628-8f0a-77c2751a8aea",
            "7cf107a6-ab22-4059-950c-f5289f940a67",
        ),
        (
            "Mandatory_SF424B_Generated",
            "E2E-SF424BMANDG",
            "Assurances for Non-Construction Programs (SF-424B - Mandatory) (Generated)",
            "52e85c6f-8685-4880-8096-e669e3f19d18",
            "cb9aef9b-c455-4c28-8e69-e6e8256580a4",
        ),
        (
            "Individual_SF424B_Generated",
            "E2E-SF424BINDG",
            "Assurances for Non-Construction Programs (SF-424B Individual) (Generated)",
            "ed47f825-9c38-4249-a589-84df5552a985",
            "7ae0a7d8-ab2c-4236-b415-175aa4fab731",
        ),
        (
            "SF424B_Generated",
            "E2E-SF424BG",
            "Assurances for Non-Construction Programs (SF-424B) (Generated)",
            "28119664-7c2a-483b-ac37-ab790657ce7b",
            "9eaa6037-0533-403b-820b-96bca2322df1",
        ),
        (
            "Mandatory_SF424D_Generated",
            "E2E-SF424DMANDG",
            "Assurances for Construction Programs (SF-424D - Mandatory) (Generated)",
            "18bb8a82-3c94-4ee6-a998-2d87bf3cc623",
            "81702f40-478b-470e-8e9b-25f3853de762",
        ),
        (
            "SF424D_Generated",
            "E2E-SF424DG",
            "Assurances for Construction Programs (SF-424D) (Generated)",
            "9e160b0d-5e3e-4780-869f-a2b162f9bb9e",
            "74f8cf25-90c4-4484-8f39-efce5dbfe85f",
        ),
        (
            "SF424A",
            "E2E-SF424A",
            "Budget Information for Non-Construction Programs (SF-424A)",
            "6c25cd41-660e-473f-abff-654083b7795d",
            "57bc877e-60b5-4ae0-bd5c-3e97248e57f2",
        ),
        (
            "SF424B",
            "E2E-SF424B",
            "Assurances for Non-Construction Programs (SF-424B)",
            "dbd8b2c4-0d6b-48b6-9427-32ee7795f4d6",
            "15d10405-d81b-4b8e-ae56-8ac1bd4c5560",
        ),
        (
            "SF424C",
            "E2E-SF424C",
            "Budget Information for Construction Programs (SF-424C)",
            "a4c8e1f2-3b6d-4e91-8a2c-7f5b9d3e6a18",
            "d9f2b6e4-1c8a-4b73-9e6f-2a5d8c4b7f19",
        ),
        (
            "SF424D",
            "E2E-SF424D",
            "Assurances for Construction Programs (SF-424D)",
            "abd9bce9-2b9b-46b8-b814-2c5cb7c5e88b",
            "2946ff6a-c2ce-4f05-8358-4dea1e2e7c51",
        ),
        (
            "SFLLL_2_0",
            "E2E-SFLLL",
            "Disclosure of Lobbying Activities (SF-LLL)",
            "f3e438ee-ff4c-475b-a058-8049aee9abda",
            "4924f35b-7941-4d50-889c-3afaa726b671",
        ),
        (
            "SupplementaryCoverSheetforNEHGrantPrograms",
            "E2E-NEHCS",
            "Supplementary Cover Sheet for NEH Grant Programs",
            "b88287e2-7e2a-4c99-8ffe-30ab50c388ef",
            "5ba6e068-8f9e-4cbc-89bf-56bbb142b842",
        ),
    ]

    for (
        form_name,
        prefix,
        form_label,
        opportunity_id,
        competition_id,
    ) in isolated_form_competitions:
        opportunity_number = f"{prefix}-ORG-IND-01"
        opportunity_title = f"E2E {form_label} ORG IND OT01"
        competition_title = f"E2E {form_label} ORG IND CT01"

        competition = _build_seeded_competition_for_form(
            db_session,
            forms[form_name],
            opportunity_id=uuid.UUID(opportunity_id),
            opportunity_number=opportunity_number,
            opportunity_title=opportunity_title,
            competition_id=uuid.UUID(competition_id),
            competition_title=competition_title,
            is_required=True,
            open_to_applicants=[
                CompetitionOpenToApplicant.INDIVIDUAL,
                CompetitionOpenToApplicant.ORGANIZATION,
            ],
        )

        if sgg_agency:
            competition.opportunity.agency_code = "SGG"
            competition.opportunity.agency_id = sgg_agency.agency_id

        for aln in competition.opportunity.opportunity_assistance_listings:
            aln.assistance_listing_number = "10.960"
            aln.program_title = "Technical Agricultural Assistance"

        db_session.flush()

    _build_prefill_competitions(db_session, forms, sgg_agency)


def _build_prefill_competitions(
    db_session: db.Session, forms: dict[str, Form], sgg_agency: Agency | None
) -> None:
    """Create the E2E-PREFILL-* opportunities that build_automatic_opportunities.py creates:
    one for each generated cover sheet, with every form that prefills from it."""
    for prefix, cover_sheet in PREFILL_COVER_SHEETS:
        title = f"E2E prefill from {cover_sheet.form_name}"
        dependent_ids = forms_that_prefill_from(cover_sheet, list(forms.values()))
        form_requirements = [(cover_sheet, True)] + [
            (form, False) for form in forms.values() if form.form_id in dependent_ids
        ]
        for form, is_required in form_requirements:
            competition = _build_seeded_competition_for_form(
                db_session,
                form,
                opportunity_id=uuid.uuid5(
                    uuid.NAMESPACE_DNS, f"simpler-grants-gov.prefill.{cover_sheet.form_id}"
                ),
                opportunity_number=f"E2E-PREFILL-{prefix}",
                opportunity_title=title,
                competition_id=uuid.uuid5(
                    uuid.NAMESPACE_DNS,
                    f"simpler-grants-gov.prefill-competition.{cover_sheet.form_id}",
                ),
                competition_title=title,
                is_required=is_required,
            )

        if sgg_agency:
            competition.opportunity.agency_code = "SGG"
            competition.opportunity.agency_id = sgg_agency.agency_id

        for aln in competition.opportunity.opportunity_assistance_listings:
            aln.assistance_listing_number = "10.960"
            aln.program_title = "Technical Agricultural Assistance"

        db_session.flush()


def _build_competitions(db_session: db.Session, forms_map: dict[str, Form]) -> CompetitionContainer:
    logger.info("Creating competitions")
    _build_pilot_competition(forms_map)
    _build_individual_only_competition(forms_map)
    _build_organization_only_competition(forms_map)
    _build_custom_test_competitions(forms_map)

    forms = list(forms_map.values())
    all_form_competition_forms = get_forms_for_all_forms_competition(forms)

    static_all_form_competition = _build_static_competition_with_all_forms(
        db_session,
        all_form_competition_forms,
        static_opportunity_id=uuid.UUID("c3c59562-a54f-4203-b0f6-98f2f0383481"),
        static_competition_id=uuid.UUID("859ab4a4-a6c3-46c5-b63e-6d1396ae9c86"),
    )
    all_form_competition = _build_competition_with_all_forms(all_form_competition_forms)
    competition_container = CompetitionContainer(
        static_competition_with_all_forms=static_all_form_competition,
        competition_with_all_forms=all_form_competition,
    )

    for form in forms:
        competition = _build_competition_for_form(form)
        competition_container.add_form_competition(form, competition)

    return competition_container


def _build_user_organizations(db_session: db.Session) -> None:
    logger.info("Creating user organizations")

    batch_size = 2

    users = factories.UserFactory.create_batch(size=batch_size)
    organizations = factories.OrganizationFactory.create_batch(size=batch_size)
    for index in range(batch_size):
        user = users[index - 1]
        organization = organizations[index - 1]
        factories.OrganizationUserFactory.create(user=user, organization=organization)


@click.command()
@click.option(
    "--iterations",
    default=1,
    help="Number of sets of opportunities to create, note that several are created per iteration",
)
@click.option(
    "--cover_all_agencies",
    default=True,
    help="Should the seed include an opportunity assigned to each agency?",
)
@click.option(
    "--steps",
    "-s",
    default=["ALL"],
    type=click.Choice(
        ["ALL", "agencies", "opps", "forms", "users", "api"],
    ),
    multiple=True,
    help="Which steps of the process should be run",
)
def seed_local_db(iterations: int, cover_all_agencies: bool, steps: list[str]) -> None:
    seed_config = SeedConfig(
        iterations=iterations,
        cover_all_agencies=cover_all_agencies,
        seed_agencies="ALL" in steps or "agencies" in steps,
        seed_opportunities="ALL" in steps or "opps" in steps,
        seed_forms="ALL" in steps or "forms" in steps,
        seed_users="ALL" in steps or "users" in steps,
        seed_e2e="ALL" in steps or "e2e" in steps,
    )

    with src.logs.init("seed_local_db"):
        logger.info("Running seed script for local DB")
        error_if_not_local()

        db_client = PostgresDBClient()

        with db_client.get_session() as db_session:
            factories._db_session = db_session
            run_seed_logic(db_session, seed_config)


def run_seed_logic(db_session: db.Session, seed_config: SeedConfig) -> None:

    if seed_config.seed_agencies:
        _build_agencies(db_session)
    if seed_config.seed_opportunities:
        _build_opportunities(db_session, seed_config.iterations, seed_config.cover_all_agencies)
        # Need to commit to force any updates made
        # after factories created objects
        db_session.commit()

    competition_container: CompetitionContainer | None = None
    if seed_config.seed_forms:
        init_form_registry()
        forms_map = _build_forms(db_session)
        competition_container = _build_competitions(db_session, forms_map)
    if seed_config.seed_users:
        create_internal_users(db_session)
        _build_organizations_and_users(db_session, competition_container)
        _build_agencies_and_users(db_session)
    if seed_config.seed_e2e:
        _build_users_and_tokens(db_session)
    db_session.commit()
