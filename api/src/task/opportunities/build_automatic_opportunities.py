import dataclasses
import logging
import os
import random
import uuid
from datetime import date
from enum import StrEnum

from sqlalchemy import or_, select

from src.adapters import db
from src.adapters.aws import S3Config
from src.adapters.db import flask_db
from src.constants.lookup_constants import (
    ApplicantType,
    CompetitionOpenToApplicant,
    FundingCategory,
    FundingInstrument,
    JobType,
    OpportunityCategory,
    OpportunityStatus,
)
from src.db.models.competition_models import (
    Competition,
    CompetitionForm,
    CompetitionInstruction,
    Form,
)
from src.db.models.opportunity_models import (
    CurrentOpportunitySummary,
    Opportunity,
    OpportunityAssistanceListing,
    OpportunityAttachment,
    OpportunitySummary,
)
from src.form_schema.forms import (
    AFRIProjectTypeGenerated_v2_0,
    AttachmentForm_v1_2,
    AttachmentsGenerated_v1_2,
    BudgetNarrativeAttachment_v1_2,
    BudgetNarrativeGenerated_v1_2,
    CD511_v1_1,
    CD511Generated_v1_1,
    EDAbstractGenerated_v1_1,
    EDSF424SupplementGenerated_v4_1,
    EPA_FORM_4700_4_v5_0,
    EPA_KEY_CONTACT_v2_0,
    EPAKeyContactsGenerated_v2_0,
    FRAF30Generated_v1_0,
    GG_LobbyingForm_v1_1,
    GGLobbyingGenerated_v1_1,
    KeyContacts_v2_0,
    KeyContactsGenerated_v2_0,
    LaborStandardsGenerated_v1_0,
    NasaOtherProjectInformationGenerated_v1_0,
    NasaPIAndAORGenerated_v1_0,
    NEHInstitutionalProfileGenerated_v1_0,
    NEHStateCouncilsGenerated_v1_0,
    NIFASupplementalInfoGenerated_v1_3,
    NSFCoverPageGenerated_v2_3,
    NSFDeviationAuthorization_v1_1,
    NSFKeyPersonExpandedGenerated_v3_3,
    NSFSuggestedReviewers_v1_1,
    OtherNarrativeAttachment_v1_2,
    OtherNarrativeGenerated_v1_2,
    PerformanceSitesGenerated_v4_0,
    PHS398ResearchPlan_v5_0,
    PHSAssignmentRequestGenerated_v4_0,
    PHSCareerDevelopmentGenerated_v6_0,
    PHSResearchTrainingGenerated_v5_0,
    ProjectAbstract_v1_2,
    ProjectAbstractGenerated_v1_2,
    ProjectAbstractSummary_v2_0,
    ProjectAbstractSummaryGenerated_v2_0,
    ProjectNarrativeAttachment_v1_2,
    ProjectNarrativeGenerated_v1_2,
    ProjectPerformanceSiteLocation_v4_0,
    RRKeyPersonExpandedGenerated_v4_0,
    RRKeyPersonGenerated_v3_0,
    RROtherProjectInformationGenerated_v1_4,
    RRPersonalDataGenerated_v1_2,
    SbirSttrInformationGenerated_v3_0,
    SF424_v4_0,
    SF424a_v1_0,
    SF424b_v1_1,
    SF424BGenerated_v1_1,
    SF424BIndividualGenerated_v1_1,
    SF424BMandatoryGenerated_v1_1,
    SF424BRRGenerated_v1_1,
    SF424c_v2_0,
    SF424d_v1_1,
    SF424DGenerated_v1_1,
    SF424DMandatoryGenerated_v1_1,
    SF424Generated_v4_0,
    SF424IndividualGenerated_v2_0,
    SF424MandatoryGenerated_v3_0,
    SF424RRGenerated_v5_0,
    SF424RRMultiProjectCoverGenerated_v4_0,
    SF424Short_v3_0,
    SF424ShortGenerated_v3_0,
    SFLLL_v2_0,
    SupplementaryNEHCoverSheet_v3_0,
    get_active_forms,
    get_forms_for_all_forms_competition,
)
from src.services.opportunity_attachments.attachment_util import get_s3_attachment_path
from src.task.ecs_background_task import ecs_background_task
from src.task.task import Task
from src.task.task_blueprint import task_blueprint
from src.util import datetime_util, file_util

logger = logging.getLogger(__name__)

DEFAULT_COMPETITION_TITLE = "Competition for testing purposes"

# Grants.gov limits competition IDs to 40 characters (CompetitionIDDataType)
PUBLIC_COMPETITION_ID_MAX_LENGTH = 40

# A new ALL-forms opportunity is created each day, with the date after this prefix
ALL_FORMS_OPPORTUNITY_NUMBER_PREFIX = "SGG-ALL-Forms-"

# The generated cover sheets that other forms prefill from, each with the suffix of its
# opportunity number: E2E-PREFILL-SF424RR
PREFILL_COVER_SHEETS: list[tuple[str, Form]] = [
    ("SF424", SF424Generated_v4_0),
    ("SF424RR", SF424RRGenerated_v5_0),
    ("SF424M", SF424MandatoryGenerated_v3_0),
    ("SF424S", SF424ShortGenerated_v3_0),
]


def build_public_competition_id(opportunity_number: str, competition_number: int) -> str:
    """Build a stable, uppercase public competition ID from the opportunity
    number, e.g. SGG-ALL-FORMS-2026-11-16-C01 for the first competition.

    Long opportunity numbers are cut so the ID stays within the limit.
    """
    suffix = f"-C{competition_number:02d}"
    return opportunity_number.upper()[: PUBLIC_COMPETITION_ID_MAX_LENGTH - len(suffix)] + suffix


def build_competition_title(opportunity_number: str, title: str) -> str:
    """Add the opportunity number to the default title, preserving custom titles."""
    if title != DEFAULT_COMPETITION_TITLE:
        return title

    # Leave the date out so each day's ALL-forms opportunity gets the same title
    if opportunity_number.startswith(ALL_FORMS_OPPORTUNITY_NUMBER_PREFIX):
        return f"ALL-Forms {DEFAULT_COMPETITION_TITLE}"
    return f"{opportunity_number.removeprefix('SGG-')} {DEFAULT_COMPETITION_TITLE}"


def forms_that_prefill_from(cover_sheet: Form, forms: list[Form]) -> list[uuid.UUID]:
    """Return the IDs of the forms that list ``cover_sheet`` in their ``prefill_sources``."""
    return [form.form_id for form in forms if cover_sheet.form_id in (form.prefill_sources or [])]


@dataclasses.dataclass
class OpportunityContainer:
    """Container class for helping create an opportunity
    and all the parts of it for testing. Most fields
    have default values that we'll use unless overriden.
    """

    ### Opportunity
    opportunity_title: str
    opportunity_number: str
    opportunity_id: uuid.UUID = dataclasses.field(default_factory=uuid.uuid4)
    agency_code: str = "SGG"
    category: OpportunityCategory = OpportunityCategory.DISCRETIONARY

    ### Assistance listing number
    # Note - only 1 is supported at the moment
    assistance_listing_number: str = "10.960"
    program_title: str = "Technical Agricultural Assistance"

    ### Opportunity summary
    summary_description: str = (
        "This opportunity exists for us to test our apply process for a given set of forms."
    )
    is_cost_sharing: bool = True
    is_forecast: bool = False
    post_date: date | None = None  # If None will default to current date
    close_date: date | None = date(2050, 1, 1)
    close_date_description: str | None = "Submissions accepted only until 5:00pm EST"
    archive_date: date | None = date(2051, 1, 1)
    expected_number_of_awards: int | None = dataclasses.field(
        default_factory=lambda: random.randint(1, 10)
    )
    estimated_total_program_funding: int | None = dataclasses.field(
        default_factory=lambda: random.randint(100_000, 999_999)
    )
    award_floor: int | None = dataclasses.field(
        default_factory=lambda: random.randint(10_000, 99_999)
    )
    award_ceiling: int | None = dataclasses.field(
        default_factory=lambda: random.randint(100_000, 999_999)
    )
    additional_info_url: str | None = "https://simpler.grants.gov"
    additional_info_url_description: str | None = "Click me for more info"
    funding_category_description: str | None = "These categories were chosen at random."
    applicant_eligibility_description: str | None = "These applicant types were chosen at random."
    agency_phone_number: str | None = "123-456-7890"
    agency_contact_description: str | None = "Bob Smith"
    agency_email_address: str | None = "fake@example.com"
    agency_email_address_description: str | None = "This is not a real email address."

    funding_instruments: list[FundingInstrument] = dataclasses.field(
        default_factory=lambda: random.sample(list(FundingInstrument), k=1)
    )
    funding_categories: list[FundingCategory] = dataclasses.field(
        default_factory=lambda: random.sample(list(FundingCategory), k=3)
    )
    applicant_types: list[ApplicantType] = dataclasses.field(
        default_factory=lambda: random.sample(list(ApplicantType), k=6)
    )

    # Note that opportunity status is recalculated hourly, so
    # setting this to something that doesn't align with our calculation
    # will be changed automatically.
    opportunity_status: OpportunityStatus = OpportunityStatus.POSTED

    ### Opportunity attachment
    # just one supported at the moment
    # If null file name, won't add.
    opportunity_attachment_file_name: str | None = "fake-NOFO.txt"
    opportunity_attachment_contents: str = "This is a fake NOFO"


@dataclasses.dataclass
class CompetitionContainer:
    ### Competition
    competition_title: str = DEFAULT_COMPETITION_TITLE
    opening_date: date | None = dataclasses.field(
        default_factory=lambda: datetime_util.get_now_us_eastern_date()
    )
    closing_date: date | None = date(2050, 1, 1)
    grace_period: int | None = 1
    contact_info: str | None = "Example Person\n123-456-7890"
    # Application is open to everyone by default
    open_to_applicants: list[CompetitionOpenToApplicant] = dataclasses.field(
        default_factory=lambda: [
            CompetitionOpenToApplicant.INDIVIDUAL,
            CompetitionOpenToApplicant.ORGANIZATION,
        ]
    )
    is_simpler_grants_enabled: bool = True

    # If you set the opportunity to have no assistance listing,
    # make sure you set this to False as the logic assumes
    # one was created otherwise.
    # This can be False even if the opportunity has one, competitions
    # don't always have an assistance listing associated.
    has_assistance_listing: bool = True

    ### Forms
    required_form_ids: list[uuid.UUID] = dataclasses.field(default_factory=list)
    optional_form_ids: list[uuid.UUID] = dataclasses.field(default_factory=list)

    ### Competition Instructions
    # note that the instructions file will be a text file due to complexities in generating PDFs
    # if no file name, won't make instructions
    competition_instructions_file_name: str | None = "competition-instructions.txt"
    competition_instructions_file_contents: str = "These are fake competition instructions"


class BuildAutomaticOpportunitiesTask(Task):

    class Metrics(StrEnum):
        OPPORTUNITY_CREATED_COUNT = "opportunity_created_count"
        OPPORTUNITY_ALREADY_EXIST_COUNT = "opportunity_already_exist_count"
        COMPETITION_BACKFILLED_COUNT = "competition_backfilled_count"

    def __init__(
        self,
        db_session: db.Session,
        s3_config: S3Config | None = None,
    ) -> None:
        super().__init__(db_session)

        if s3_config is None:
            s3_config = S3Config()

        self.s3_config = s3_config
        # This just exists to make tests easier to find the opportunities created
        self.opportunities: list[Opportunity] = []

    def run_task(self) -> None:
        if os.getenv("ENVIRONMENT", None) not in [
            "grantor1",
            "infra-sgg1",
            "infra-sgg2",
            "infra-sgg3",
            "local",
            "dev",
            "staging",
            "training",
        ]:
            raise Exception("This task is not meant to be run in production")

        with self.db_session.begin():
            self.create_opportunities()

    def create_opportunities(self) -> None:
        # Fetch all non-deprecated forms
        forms = [form for form in get_active_forms() if not form.is_deprecated]

        # For each form, create an opportunity with just that form
        # Use uuid5 to create deterministic UUIDs based on form ID
        for form in forms:
            # Create a deterministic UUID based on the form ID
            form_opportunity_id = uuid.uuid5(
                uuid.NAMESPACE_DNS, f"simpler-grants-gov.form.{form.form_id}"
            )
            self.create_opportunity(
                OpportunityContainer(
                    opportunity_title=f"Opportunity for form {form.short_form_name}",
                    opportunity_number=f"SGG-{form.short_form_name}",
                    opportunity_id=form_opportunity_id,
                ),
                competitions=[CompetitionContainer(optional_form_ids=[form.form_id])],
            )

        # Always create an opportunity with all forms
        # that way if we add new forms, they're added
        # and we don't have to adjust something existing
        all_forms_opportunity_number = f"{ALL_FORMS_OPPORTUNITY_NUMBER_PREFIX}{datetime_util.get_now_us_eastern_date().isoformat()}"
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title=f"Opportunity with ALL forms - {datetime_util.get_now_us_eastern_date().isoformat()}",
                opportunity_number=all_forms_opportunity_number,
                opportunity_id=uuid.uuid5(
                    uuid.NAMESPACE_DNS,
                    f"simpler-grants-gov.all-forms.{all_forms_opportunity_number}",
                ),
            ),
            competitions=[
                CompetitionContainer(
                    optional_form_ids=[
                        form.form_id for form in get_forms_for_all_forms_competition(forms)
                    ]
                )
            ],
        )
        self.backfill_previous_all_forms_opportunities()

        # Create various other specific scenarios
        self._create_opportunity_scenarios()
        self._create_prefill_opportunities(forms)

    def _create_prefill_opportunities(self, forms: list[Form]) -> None:
        """Create an opportunity for each generated cover sheet, with every form that prefills
        from it, which allows a tester to fill in the cover sheet and check the answers that
        prefill copies into the other forms.

        The forms come from each form's ``prefill_sources``, so a form that adds a cover sheet
        to its sources joins that cover sheet's opportunity.
        """
        for prefix, cover_sheet in PREFILL_COVER_SHEETS:
            self.create_opportunity(
                OpportunityContainer(
                    opportunity_title=f"E2E prefill from {cover_sheet.form_name}",
                    opportunity_number=f"E2E-PREFILL-{prefix}",
                    opportunity_id=uuid.uuid5(
                        uuid.NAMESPACE_DNS, f"simpler-grants-gov.prefill.{cover_sheet.form_id}"
                    ),
                ),
                competitions=[
                    CompetitionContainer(
                        competition_title=f"E2E prefill from {cover_sheet.form_name}",
                        required_form_ids=[cover_sheet.form_id],
                        optional_form_ids=forms_that_prefill_from(cover_sheet, forms),
                    )
                ],
            )

    def _create_isolated_form_opportunity(
        self, prefix: str, form_label: str, form_id: uuid.UUID, opportunity_id: uuid.UUID
    ) -> None:
        """Create a single-form test opportunity open to both organizations and individuals."""
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title=f"E2E {form_label} ORG IND OT01",
                opportunity_number=f"{prefix}-ORG-IND-01",
                opportunity_id=opportunity_id,
            ),
            competitions=[
                CompetitionContainer(
                    competition_title=f"E2E {form_label} ORG IND CT01",
                    required_form_ids=[form_id],
                    open_to_applicants=[
                        CompetitionOpenToApplicant.INDIVIDUAL,
                        CompetitionOpenToApplicant.ORGANIZATION,
                    ],
                )
            ],
        )

    def _create_opportunity_scenarios(self) -> None:
        """Define opportunity scenarios for various specific
        cases we want to build for testing or demoing"""

        ### Only open to organizations
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="Opportunity open to only organizations",
                opportunity_number="SGG-org-only-test",
                opportunity_id=uuid.UUID("10000000-0000-0000-0000-000000000001"),
            ),
            competitions=[
                CompetitionContainer(
                    required_form_ids=[ProjectAbstractSummary_v2_0.form_id],
                    optional_form_ids=[BudgetNarrativeAttachment_v1_2.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
                )
            ],
        )

        ### Only open to individuals
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="Opportunity open to only individuals",
                opportunity_number="SGG-indv-only-test",
                opportunity_id=uuid.UUID("10000000-0000-0000-0000-000000000002"),
            ),
            competitions=[
                CompetitionContainer(
                    required_form_ids=[ProjectAbstractSummary_v2_0.form_id],
                    optional_form_ids=[BudgetNarrativeAttachment_v1_2.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.INDIVIDUAL],
                )
            ],
        )
        ### Test data 1 for only individuals - all forms are required
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="Test data 1 for only individuals - all forms are required",
                opportunity_number="SGG-indv-only-test-1",
                opportunity_id=uuid.UUID("10000000-0000-0000-0000-000000000009"),
            ),
            competitions=[
                CompetitionContainer(
                    required_form_ids=[
                        SF424_v4_0.form_id,
                        SF424a_v1_0.form_id,
                        SF424b_v1_1.form_id,
                        ProjectAbstractSummary_v2_0.form_id,
                        ProjectNarrativeAttachment_v1_2.form_id,
                        BudgetNarrativeAttachment_v1_2.form_id,
                        SFLLL_v2_0.form_id,
                    ],
                    open_to_applicants=[CompetitionOpenToApplicant.INDIVIDUAL],
                )
            ],
        )
        ### Test data 2 for only individuals - Some forms are required
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="Test data 2 for only individuals - Some forms are required",
                opportunity_number="SGG-indv-only-test-2",
                opportunity_id=uuid.UUID("10000000-0000-0000-0000-000000000010"),
            ),
            competitions=[
                CompetitionContainer(
                    required_form_ids=[SF424_v4_0.form_id, ProjectAbstractSummary_v2_0.form_id],
                    optional_form_ids=[
                        SF424a_v1_0.form_id,
                        SF424b_v1_1.form_id,
                        ProjectNarrativeAttachment_v1_2.form_id,
                        BudgetNarrativeAttachment_v1_2.form_id,
                        SFLLL_v2_0.form_id,
                    ],
                    open_to_applicants=[CompetitionOpenToApplicant.INDIVIDUAL],
                )
            ],
        )
        ### Test data 3 for only individuals - All forms are Optional
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="Test data 3 for only individuals - All forms are Optional",
                opportunity_number="SGG-indv-only-test-3",
                opportunity_id=uuid.UUID("10000000-0000-0000-0000-000000000011"),
            ),
            competitions=[
                CompetitionContainer(
                    optional_form_ids=[
                        SF424_v4_0.form_id,
                        SF424a_v1_0.form_id,
                        SF424b_v1_1.form_id,
                        ProjectAbstractSummary_v2_0.form_id,
                        ProjectNarrativeAttachment_v1_2.form_id,
                        BudgetNarrativeAttachment_v1_2.form_id,
                        SFLLL_v2_0.form_id,
                    ],
                    open_to_applicants=[CompetitionOpenToApplicant.INDIVIDUAL],
                )
            ],
        )
        ### Mock BOR Opportunity
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="MOCK PILOT - Native American Affairs: Technical Assistance to Tribes for Fiscal Year 2025",
                opportunity_number="MOCK-R25AS00293-Dec102025",
                opportunity_id=uuid.UUID("10000000-0000-0000-0000-000000000003"),
                agency_code="DOI-BOR",
                category=OpportunityCategory.DISCRETIONARY,
                assistance_listing_number="15.519",
                program_title="Indian Tribal Water Resources Development, Management, and Protection",
                summary_description="THIS IS NOT A REAL OPPORTUNITY - This is a copy of one from our production environment. The Bureau of Reclamation (Reclamation) through the Native American Affairs Technical Assistance Program (NAA/TAP), provides financial and technical assistance to federally recognized Tribes.The objective of this NOFO is to invite federally recognized Tribes to submit proposals for financial assistance for projects and activities that develop, manage, and protect their water and water related resources. Reclamation plans to make Fiscal Year 2025 funds available for proposals selected from this NOFO through Reclamation's five Regional Offices.Maximum award per applicant: $2,000,000; $1,000,000 per proposal.No cost share requirement; however, partnering and collaboration is encouraged. For further information on the NAA/TAP please visit: www.usbr.gov/native/programs/TAPprogram.html",
                is_cost_sharing=False,
                close_date=date(2026, 12, 31),
                close_date_description=None,
                expected_number_of_awards=None,
                estimated_total_program_funding=7_000_000,
                award_floor=50_000,
                award_ceiling=1_000_000,
                additional_info_url=None,
                additional_info_url_description=None,
                applicant_eligibility_description="To be considered for this program, applicants will meet all the following eligibility requirements:The Tribe must be a federally recognized Indian Tribe, as defined in 25 U.S.C. Section 5304, andThe Tribe must be located in one or more of the 17 western states identified in the Reclamation Act of June 17, 1902, as amended and supplemented: Arizona, California, Colorado, Idaho, Kansas, Montana, Nebraska, Nevada, New Mexico, North Dakota, Oklahoma, Oregon, South Dakota, Texas, Utah, Washington, and Wyoming.Any applicant with an enacted Indian Water Rights Settlement, should identify the settlement in their application and might not be eligible for an award under this NOFO due to the uniqueness of each settlement.Eligible activities may include, but are not limited to:Water need and water infrastructure assessments.Water management plans and studies.Short-term water quality or water measurement data collection and assessment to inform new management approaches.Training for Tribal staff and managers in areas of water resources' development, management and protection.Drilling domestic or stock watering wells.On-the-ground activities related to riparian and aquatic habitat with the goal to maintain or improve water quantity or water quality:Restoring wetlands.Controlling erosion.Stabilizing streambanks.Constructing ponds.Developing water basin plans.Distinct, stand-alone water related activities that are part of a larger project. Please note, if the work for which you are requesting funding is a phase of a larger project, please only describe the work that is reflected in the budget and exclude description of other activities or components of the overall projectProject activities not eligible for funding under this NOFO include, but are not limited to:Feasibility studies (as defined under Reclamation law, which require express congressional authorization).Activities that lack definable products or deliverables.Specific employment positions within an Indian Tribe.Activities with a duration of more than 2 years from date of execution of a grant/cooperative agreement.Activities that generate data or analyses that have the potential to compromise any study or activities of a U.S. Department of the Interior (Department) Indian water rights negotiation or the Department of Justice in its pursuit of related Indian water rights claims.Activities related to non-Federal or non-tribal dams and associated structures.Activities providing funding for the administration of contracts or agreements under P.L. 93-638 that are unrelated to the NAA/TAP.Purchase of equipment as the sole purpose of the activity.Water purchases including the purchase or leasing of water rights or water shares.Activities in direct support of litigation of any kind.Activities that will obligate Reclamation to provide, or are not sustainable unless Reclamation does provide, on-going funding, such as an obligation to provide future funding for operation, maintenance, or replacement.Biological activities such as:fisheries work (including collection, analysis and evaluation of background data);habitat restoration unless directly related to water quality and quantity; andecosystem based activities such as biological surveys, air quality monitoring, and watershed-scale management.",
                funding_category_description=None,
                funding_instruments=[
                    FundingInstrument.COOPERATIVE_AGREEMENT,
                    FundingInstrument.GRANT,
                ],
                funding_categories=[FundingCategory.NATURAL_RESOURCES],
                applicant_types=[
                    ApplicantType.FEDERALLY_RECOGNIZED_NATIVE_AMERICAN_TRIBAL_GOVERNMENTS
                ],
                opportunity_attachment_file_name=None,  # We'll manually upload files
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="Native American Affairs: Technical Assistance to Tribes for Fiscal Year 2025",
                    required_form_ids=[
                        SF424_v4_0.form_id,
                        SF424a_v1_0.form_id,
                        BudgetNarrativeAttachment_v1_2.form_id,
                        ProjectAbstractSummary_v2_0.form_id,
                        ProjectNarrativeAttachment_v1_2.form_id,
                    ],
                    optional_form_ids=[SF424b_v1_1.form_id, SFLLL_v2_0.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
                    closing_date=date(2026, 12, 31),
                    grace_period=None,
                    competition_instructions_file_name=None,  # We'll manually upload files
                )
            ],
        )

        ### Mock DOJ Opportunity
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="DOJ Mock Opportunity",
                opportunity_number="MOCK-O-OVW-2025-172425-Dec102025",
                opportunity_id=uuid.UUID("10000000-0000-0000-0000-000000000004"),
                agency_code="USDOJ-OJP-OVW",
                category=OpportunityCategory.MANDATORY,
                assistance_listing_number="16.557",
                program_title="Tribal Domestic Violence and Sexual Assault Coalitions Grant Program",
                summary_description="THIS IS NOT A REAL OPPORTUNITY - This is a copy of one from our production environment. The OVW Grants to Tribal Domestic Violence and Sexual Assault Coalitions Program supports the development and operation of nonprofit, nongovernmental Tribal domestic violence and sexual assault coalitions. Eligible applicants will be invited by OVW to apply. Each recognized coalition will receive the same amount of base funding. Sexual assault coalitions and dual domestic violence/sexual assault coalitions will receive an additional amount for sexual assault-focused project activities.",
                is_cost_sharing=False,
                close_date=date(2026, 12, 31),
                close_date_description=None,
                expected_number_of_awards=21,
                estimated_total_program_funding=7_809_648,
                award_floor=337_640,
                award_ceiling=371_888,
                additional_info_url="https://www.justice.gov/ovw/media/1408381/dl?inline",
                additional_info_url_description="Full announcement",
                applicant_eligibility_description="Eligible applicants are limited to: recognized tribal domestic violence and sexual assault coalitions.",
                funding_category_description=None,
                funding_instruments=[FundingInstrument.GRANT],
                funding_categories=[FundingCategory.LAW_JUSTICE_AND_LEGAL_SERVICES],
                applicant_types=[
                    ApplicantType.OTHER_NATIVE_AMERICAN_TRIBAL_ORGANIZATIONS,
                    ApplicantType.NONPROFITS_NON_HIGHER_EDUCATION_WITH_501C3,
                    ApplicantType.OTHER,
                ],
                opportunity_attachment_file_name=None,  # We'll manually upload files
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="Tribal Domestic Violence and Sexual Assault Coalitions Grant Program",
                    required_form_ids=[SF424_v4_0.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
                    closing_date=date(2026, 12, 31),
                    grace_period=None,
                    competition_instructions_file_name=None,  # We'll manually upload files
                )
            ],
        )

        ### SIMP Parent Agency - Test Opportunities (for sub-agency filter testing)
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="SIMP Parent Agency Test Opportunity 001",
                opportunity_number="SIMP-001",
                opportunity_id=uuid.UUID("10000000-0000-0000-0000-000000000005"),
                agency_code="SIMP",
                summary_description="THIS IS NOT A REAL OPPORTUNITY - Used for testing sub-agency filter behavior.",
                close_date=date(2050, 1, 1),
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="SIMP Parent Agency Test Competition 001",
                    required_form_ids=[SF424_v4_0.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
                )
            ],
        )

        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="SIMP Parent Agency Test Opportunity 002",
                opportunity_number="SIMP-002",
                opportunity_id=uuid.UUID("10000000-0000-0000-0000-000000000006"),
                agency_code="SIMP",
                summary_description="THIS IS NOT A REAL OPPORTUNITY - Used for testing sub-agency filter behavior.",
                close_date=date(2050, 1, 1),
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="SIMP Parent Agency Test Competition 002",
                    required_form_ids=[SF424_v4_0.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
                )
            ],
        )

        ### SIMP-SUB Sub-Agency - Test Opportunities (for sub-agency filter testing)
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="SIMP Sub-Agency Test Opportunity 001",
                opportunity_number="SIMP-SUB-001",
                opportunity_id=uuid.UUID("10000000-0000-0000-0000-000000000007"),
                agency_code="SIMP-SUB",
                summary_description="THIS IS NOT A REAL OPPORTUNITY - Used for testing sub-agency filter behavior.",
                close_date=date(2050, 1, 1),
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="SIMP Sub-Agency Test Competition 001",
                    required_form_ids=[SF424_v4_0.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
                )
            ],
        )

        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="SIMP Sub-Agency Test Opportunity 002",
                opportunity_number="SIMP-SUB-002",
                opportunity_id=uuid.UUID("10000000-0000-0000-0000-000000000008"),
                agency_code="SIMP-SUB",
                summary_description="THIS IS NOT A REAL OPPORTUNITY - Used for testing sub-agency filter behavior.",
                close_date=date(2050, 1, 1),
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="SIMP Sub-Agency Test Competition 002",
                    required_form_ids=[SF424_v4_0.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
                )
            ],
        )

        ### SIMP-SUB-DIV Sub-Agency - Test Cert Opportunities (for multilevel agency filter testing)
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="SIMP-SUB-DIV Test Cert Opportunity PKG001",
                opportunity_number="SIMP-SUB-TEST-CERT-SF424-PKG001",
                opportunity_id=uuid.UUID("20000000-0000-0000-0001-000000000001"),
                agency_code="SIMP-SUB-DIV",
                summary_description="THIS IS NOT A REAL OPPORTUNITY - Used for testing multilevel agency filter behavior.",
                close_date=date(2050, 1, 1),
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="SIMP-SUB-DIV Test Cert Competition PKG001",
                    required_form_ids=[SF424_v4_0.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
                )
            ],
        )

        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="SIMP-SUB-DIV Test Cert Opportunity PKG002",
                opportunity_number="SIMP-SUB-TEST-CERT-SF424-PKG002",
                opportunity_id=uuid.UUID("20000000-0000-0000-0001-000000000002"),
                agency_code="SIMP-SUB-DIV",
                summary_description="THIS IS NOT A REAL OPPORTUNITY - Used for testing multilevel agency filter behavior.",
                close_date=date(2050, 1, 1),
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="SIMP-SUB-DIV Test Cert Competition PKG002",
                    required_form_ids=[SF424_v4_0.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
                )
            ],
        )

        ### SIMP-SUB-DIV-OFF Sub-Agency - Test Cert Opportunities (for multilevel agency filter testing)
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="SIMP-SUB-DIV-OFF Test Cert Opportunity PKG003",
                opportunity_number="SIMP-SUB-TEST-CERT-SF424-PKG003",
                opportunity_id=uuid.UUID("20000000-0000-0000-0002-000000000001"),
                agency_code="SIMP-SUB-DIV-OFF",
                summary_description="THIS IS NOT A REAL OPPORTUNITY - Used for testing multilevel agency filter behavior.",
                close_date=date(2050, 1, 1),
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="SIMP-SUB-DIV-OFF Test Cert Competition PKG003",
                    required_form_ids=[SF424_v4_0.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
                )
            ],
        )

        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="SIMP-SUB-DIV-OFF Test Cert Opportunity PKG004",
                opportunity_number="SIMP-SUB-TEST-CERT-SF424-PKG004",
                opportunity_id=uuid.UUID("20000000-0000-0000-0002-000000000002"),
                agency_code="SIMP-SUB-DIV-OFF",
                summary_description="THIS IS NOT A REAL OPPORTUNITY - Used for testing multilevel agency filter behavior.",
                close_date=date(2050, 1, 1),
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="SIMP-SUB-DIV-OFF Test Cert Competition PKG004",
                    required_form_ids=[SF424_v4_0.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
                )
            ],
        )

        ### SIMP-SUB-DIV2 Sub-Agency - Test Cert Opportunities (for multilevel agency filter testing)
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="SIMP-SUB-DIV2 Test Cert Opportunity PKG005",
                opportunity_number="SIMP-SUB-TEST-CERT-SF424-PKG005",
                opportunity_id=uuid.UUID("20000000-0000-0000-0003-000000000001"),
                agency_code="SIMP-SUB-DIV2",
                summary_description="THIS IS NOT A REAL OPPORTUNITY - Used for testing multilevel agency filter behavior.",
                close_date=date(2050, 1, 1),
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="SIMP-SUB-DIV2 Test Cert Competition PKG005",
                    required_form_ids=[SF424_v4_0.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
                )
            ],
        )

        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="SIMP-SUB-DIV2 Test Cert Opportunity PKG006",
                opportunity_number="SIMP-SUB-TEST-CERT-SF424-PKG006",
                opportunity_id=uuid.UUID("20000000-0000-0000-0003-000000000002"),
                agency_code="SIMP-SUB-DIV2",
                summary_description="THIS IS NOT A REAL OPPORTUNITY - Used for testing multilevel agency filter behavior.",
                close_date=date(2050, 1, 1),
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="SIMP-SUB-DIV2 Test Cert Competition PKG006",
                    required_form_ids=[SF424_v4_0.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
                )
            ],
        )

        ### SIMP-SUB-DIV2-OFF2 Sub-Agency - Test Cert Opportunities (for multilevel agency filter testing)
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="SIMP-SUB-DIV2-OFF2 Test Cert Opportunity PKG007",
                opportunity_number="SIMP-SUB-TEST-CERT-SF424-PKG007",
                opportunity_id=uuid.UUID("20000000-0000-0000-0004-000000000001"),
                agency_code="SIMP-SUB-DIV2-OFF2",
                summary_description="THIS IS NOT A REAL OPPORTUNITY - Used for testing multilevel agency filter behavior.",
                close_date=date(2050, 1, 1),
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="SIMP-SUB-DIV2-OFF2 Test Cert Competition PKG007",
                    required_form_ids=[SF424_v4_0.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
                )
            ],
        )

        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="SIMP-SUB-DIV2-OFF2 Test Cert Opportunity PKG008",
                opportunity_number="SIMP-SUB-TEST-CERT-SF424-PKG008",
                opportunity_id=uuid.UUID("20000000-0000-0000-0004-000000000002"),
                agency_code="SIMP-SUB-DIV2-OFF2",
                summary_description="THIS IS NOT A REAL OPPORTUNITY - Used for testing multilevel agency filter behavior.",
                close_date=date(2050, 1, 1),
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="SIMP-SUB-DIV2-OFF2 Test Cert Competition PKG008",
                    required_form_ids=[SF424_v4_0.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
                )
            ],
        )

        ### --- Apply Happy Path data similar to local seed ---
        # Opportunity with static OpportunityID open to both orgs and individuals
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="TEST-APPLY-ORG-IND-OT01",
                opportunity_number="TEST-APPLY-ORG-IND-ON01",
                opportunity_id=uuid.UUID("f7a1c2b3-4d5e-6789-8abc-1234567890ab"),
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="TEST-APPLY-ORG-IND-CT01",
                    required_form_ids=[SF424b_v1_1.form_id],
                    optional_form_ids=[SFLLL_v2_0.form_id],
                    open_to_applicants=[
                        CompetitionOpenToApplicant.ORGANIZATION,
                        CompetitionOpenToApplicant.INDIVIDUAL,
                    ],
                )
            ],
        )

        # Opportunity with static OpportunityID open to orgs only
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="TEST-APPLY-ORG-OT01",
                opportunity_number="TEST-APPLY-ORG-ON01",
                opportunity_id=uuid.UUID("b3c4d5e6-7f80-9012-abcd-3456789012cd"),
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="TEST-APPLY-ORG-CT01",
                    required_form_ids=[SF424b_v1_1.form_id],
                    optional_form_ids=[SFLLL_v2_0.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
                )
            ],
        )

        # Opportunity with static OpportunityID open to individuals only
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="TEST-APPLY-IND-OT01",
                opportunity_number="TEST-APPLY-IND-ON01",
                opportunity_id=uuid.UUID("d5e6f7a8-0912-1234-cdef-5678901234ef"),
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="TEST-APPLY-IND-CT01",
                    required_form_ids=[SF424b_v1_1.form_id],
                    optional_form_ids=[SFLLL_v2_0.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.INDIVIDUAL],
                )
            ],
        )

        # Seed opportunities for alphanumeric ALN testing in lower environments.
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="TEST-ALN-ALPHANUM-OT01",
                opportunity_number="TEST-ALN-ALPHANUM-ON01",
                opportunity_id=uuid.UUID("10000000-0000-0000-0000-000000000012"),
                assistance_listing_number="93.KT1",
                program_title="Alphanumeric ALN Test Program 1",
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="TEST-ALN-ALPHANUM-CT01",
                    required_form_ids=[SF424b_v1_1.form_id],
                    optional_form_ids=[SFLLL_v2_0.form_id],
                    open_to_applicants=[
                        CompetitionOpenToApplicant.ORGANIZATION,
                        CompetitionOpenToApplicant.INDIVIDUAL,
                    ],
                )
            ],
        )

        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="TEST-ALN-ALPHANUM-OT02",
                opportunity_number="TEST-ALN-ALPHANUM-ON02",
                opportunity_id=uuid.UUID("10000000-0000-0000-0000-000000000013"),
                assistance_listing_number="93.AA1",
                program_title="Alphanumeric ALN Test Program 2",
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="TEST-ALN-ALPHANUM-CT02",
                    required_form_ids=[SF424b_v1_1.form_id],
                    optional_form_ids=[SFLLL_v2_0.form_id],
                    open_to_applicants=[CompetitionOpenToApplicant.ORGANIZATION],
                )
            ],
        )

        # Opportunity with static OpportunityID open to both orgs and ind
        self.create_opportunity(
            OpportunityContainer(
                opportunity_title="TEST-PRINT-ORG-IND-OT01",
                opportunity_number="TEST-PRINT-ORG-IND-ON01",
                opportunity_id=uuid.UUID("f21dc67e-84d8-4e2b-ae3e-2d68f83957db"),
            ),
            competitions=[
                CompetitionContainer(
                    competition_title="TEST-PRINT-ORG-IND-CT01",
                    required_form_ids=[ProjectAbstractSummary_v2_0.form_id],
                    open_to_applicants=[
                        CompetitionOpenToApplicant.INDIVIDUAL,
                        CompetitionOpenToApplicant.ORGANIZATION,
                    ],
                )
            ],
        )

        # Isolated form test opportunities
        ISOLATED_FORM_OPPORTUNITIES = [
            # form names are abbreviated in opportunity number to be under the 40 char limit
            (
                "E2E-ATTG",
                "Attachments (Generated)",
                AttachmentsGenerated_v1_2.form_id,
                "84fd9552-81fa-4765-a6f0-13ece83d68ab",
            ),
            (
                "E2E-ATT",
                "Attachment Form",
                AttachmentForm_v1_2.form_id,
                "97ee34df-fd89-400d-b4d4-ac9c5c7f61c1",
            ),
            (
                "E2E-BNA",
                "Budget Narrative Attachment Form",
                BudgetNarrativeAttachment_v1_2.form_id,
                "caea0f33-b356-4fcd-aae3-c0244e11da1e",
            ),
            ("E2E-CD511", "CD511 Form", CD511_v1_1.form_id, "5b890089-2bb2-4123-82cd-3d321ca62efe"),
            (
                "E2E-BNAG",
                "Budget Narrative Attachment Form (Generated)",
                BudgetNarrativeGenerated_v1_2.form_id,
                "c45674bf-a5e8-4f90-b098-ff5158f08c5e",
            ),
            (
                "E2E-PRTG",
                "PHS 398 Research Training Program Plan",
                PHSResearchTrainingGenerated_v5_0.form_id,
                "1809b683-2b2f-4419-878f-ade5be1b9334",
            ),
            (
                "E2E-PCDG",
                "PHS 398 Career Development Award Supplemental Form",
                PHSCareerDevelopmentGenerated_v6_0.form_id,
                "a0338d21-e63b-4b66-a40a-cc5a95a1e055",
            ),
            (
                "E2E-EDAG",
                "ED Abstract Form",
                EDAbstractGenerated_v1_1.form_id,
                "ea981400-e64a-4d17-a337-5b26b15f43cd",
            ),
            (
                "E2E-PHSRP",
                "PHS 398 Research Plan",
                PHS398ResearchPlan_v5_0.form_id,
                "42e83601-97ac-5980-9fb1-577d2e1735f5",
            ),
            (
                "E2E-EPA4700",
                "EPA Form 4700-4",
                EPA_FORM_4700_4_v5_0.form_id,
                "95f80b3b-c119-4a89-a50f-1b47b95a9191",
            ),
            (
                "E2E-EPAKC",
                "EPA Key Contacts Form",
                EPA_KEY_CONTACT_v2_0.form_id,
                "1cc0cbb3-cc2a-4c09-a001-ad1f2d9aa631",
            ),
            (
                "E2E-EPAKCG",
                "EPA Key Contacts Form (Generated)",
                EPAKeyContactsGenerated_v2_0.form_id,
                "b677779b-2081-4212-8f38-7781f43af676",
            ),
            (
                "E2E-GGLOB",
                "Grants.gov Lobbying Form",
                GG_LobbyingForm_v1_1.form_id,
                "552d5866-501a-40b6-b1ce-2efc7a2d3aa5",
            ),
            (
                "E2E-KC",
                "Key Contacts Form",
                KeyContacts_v2_0.form_id,
                "3f6a8c2e-9d41-4b7a-8e15-6a2f9c4d7b31",
            ),
            (
                "E2E-KCG",
                "Key Contacts Form (Generated)",
                KeyContactsGenerated_v2_0.form_id,
                "1954f7d4-9d41-4d52-b7fc-c97d28815a9b",
            ),
            (
                "E2E-ONA",
                "Other Narrative Attachments",
                OtherNarrativeAttachment_v1_2.form_id,
                "717b7f78-52f2-49f9-b1b8-5d7118313d2a",
            ),
            (
                "E2E-ONAG",
                "Other Narrative Attachments (Generated)",
                OtherNarrativeGenerated_v1_2.form_id,
                "3675dfde-0c28-44aa-a733-b3ce88b29b3a",
            ),
            (
                "E2E-PABS",
                "Project Abstract",
                ProjectAbstract_v1_2.form_id,
                "d3081452-2cf8-4817-9abf-812e5d794485",
            ),
            (
                "E2E-PABSG",
                "Project Abstract (Generated)",
                ProjectAbstractGenerated_v1_2.form_id,
                "2e5d8bcd-bf18-449e-809c-15d21de7a22f",
            ),
            (
                "E2E-NSFDA",
                "NSF Deviation Authorization",
                NSFDeviationAuthorization_v1_1.form_id,
                "6d58e0cb-9b08-5732-b4a5-4df7f8cedfa7",
            ),
            (
                "E2E-NSFSR",
                "NSF Suggested Reviewers",
                NSFSuggestedReviewers_v1_1.form_id,
                "97621d95-418a-4c00-96ab-3817c7dc7fe2",
            ),
            (
                "E2E-PABSS",
                "Project Abstract Summary",
                ProjectAbstractSummary_v2_0.form_id,
                "e3bfbd7b-2205-46a8-9aa3-714f7e130958",
            ),
            (
                "E2E-PABSSG",
                "Project Abstract Summary (Generated)",
                ProjectAbstractSummaryGenerated_v2_0.form_id,
                "e7b1eeb7-968e-5ad7-a682-92bf4f6fe478",
            ),
            (
                "E2E-PNA",
                "Project Narrative Attachment Form",
                ProjectNarrativeAttachment_v1_2.form_id,
                "6bdc2df3-6e51-4aea-89af-bade326feba1",
            ),
            (
                "E2E-PNAG",
                "Project Narrative Attachment Form (Generated)",
                ProjectNarrativeGenerated_v1_2.form_id,
                "3b41ad38-a4eb-43e2-b124-7ebf56b05b1a",
            ),
            (
                "E2E-PPSL",
                "Project Performance Site Location(s)",
                ProjectPerformanceSiteLocation_v4_0.form_id,
                "8a30cbe2-f297-49b7-b996-fc22982a3eb5",
            ),
            (
                "E2E-PPSLG",
                "Project Performance Site Location(s) (Generated)",
                PerformanceSitesGenerated_v4_0.form_id,
                "4b585a14-ab56-42c1-a01f-78eba5b93d97",
            ),
            (
                "E2E-RRKPG",
                "R&R Senior/Key Person Profile (Generated)",
                RRKeyPersonGenerated_v3_0.form_id,
                "17a8581a-779f-4199-a3f6-a2ffe7293dec",
            ),
            (
                "E2E-RRKPEG",
                "R&R Senior/Key Person Profile (Expanded) (Generated)",
                RRKeyPersonExpandedGenerated_v4_0.form_id,
                "60993a94-d03a-4fcd-a97d-59608282c1c4",
            ),
            (
                "E2E-NSFKPEG",
                "NSF Senior/Key Person Profile (Expanded) (Generated)",
                NSFKeyPersonExpandedGenerated_v3_3.form_id,
                "7b0b7e69-0943-429e-b380-ebaf69985400",
            ),
            (
                "E2E-RROPIG",
                "Research And Related Other Project Information (Generated)",
                RROtherProjectInformationGenerated_v1_4.form_id,
                "a1da3b62-046e-5a6c-9125-eb9bfff1d65f",
            ),
            (
                "E2E-SBIRG",
                "SBIR/STTR Information (Generated)",
                SbirSttrInformationGenerated_v3_0.form_id,
                "d6310a13-d725-5af5-82b6-c1a3853b1a43",
            ),
            (
                "E2E-RRPDG",
                "Research & Related Personal Data (Generated)",
                RRPersonalDataGenerated_v1_2.form_id,
                "34f51b1c-f338-569e-8df0-db9121de06b5",
            ),
            (
                "E2E-NASAOPIG",
                "NASA Other Project Information (Generated)",
                NasaOtherProjectInformationGenerated_v1_0.form_id,
                "463a781d-99c5-40e8-aa6a-ab9422278d43",
            ),
            (
                "E2E-NASAPIAORG",
                "NASA - PI and AOR Supplemental Data Sheet (Generated)",
                NasaPIAndAORGenerated_v1_0.form_id,
                "17281277-7149-4a77-b13e-89fe7e2f344a",
            ),
            (
                "E2E-SF424INDG",
                "Application for Federal Domestic Assistance - Individual (Generated)",
                SF424IndividualGenerated_v2_0.form_id,
                "9b289ebf-b283-4f99-8e52-2f5574b5d998",
            ),
            (
                "E2E-SF424RRG",
                "Application for Federal Assistance (SF 424 R&R) (Generated)",
                SF424RRGenerated_v5_0.form_id,
                "1000d30f-4679-4f47-851a-fb044fa63bd9",
            ),
            (
                "E2E-RRMPCG",
                "SF-424 R&R Multi-Project Cover (Generated)",
                SF424RRMultiProjectCoverGenerated_v4_0.form_id,
                "bcc362c8-9188-4362-b263-8b296a2a2b76",
            ),
            (
                "E2E-LABSTDG",
                "Assurances as to Labor Standards (Generated)",
                LaborStandardsGenerated_v1_0.form_id,
                "aa3eeea0-a6e7-4780-9ebb-5f01bcefcc79",
            ),
            (
                "E2E-FRAF30G",
                "FRA F 30 (Generated)",
                FRAF30Generated_v1_0.form_id,
                "a7951eec-d268-4bb1-a34d-2caea9af2a44",
            ),
            (
                "E2E-GGLOBG",
                "Grants.gov Lobbying Form (Generated)",
                GGLobbyingGenerated_v1_1.form_id,
                "0813469f-c681-4071-b20c-841c75ab6d66",
            ),
            (
                "E2E-CD511G",
                "CD511 Form (Generated)",
                CD511Generated_v1_1.form_id,
                "0d3a155f-9fc4-41d5-85a9-c930377e9f57",
            ),
            (
                "E2E-AFRIG",
                "AFRI Project Type (Generated)",
                AFRIProjectTypeGenerated_v2_0.form_id,
                "87a35aac-ee64-4019-aca1-fdc598e7c1c4",
            ),
            (
                "E2E-PHSARG",
                "PHS Assignment Request Form (Generated)",
                PHSAssignmentRequestGenerated_v4_0.form_id,
                "c11b34b3-91c4-42a0-baa7-69ac6853a36d",
            ),
            (
                "E2E-NEHSCG",
                "Supplementary Cover Sheet for NEH State Councils (Generated)",
                NEHStateCouncilsGenerated_v1_0.form_id,
                "739b71d0-fa82-428d-a449-b9f183482e3a",
            ),
            (
                "E2E-NIFASIG",
                "NIFA Supplemental Information (Generated)",
                NIFASupplementalInfoGenerated_v1_3.form_id,
                "9a155709-fb5b-4993-b46c-df800b4c4af8",
            ),
            (
                "E2E-NSFCPG",
                "NSF Cover Page (Generated)",
                NSFCoverPageGenerated_v2_3.form_id,
                "5fd93971-e380-4eff-a833-037c8c1986e8",
            ),
            (
                "E2E-NEHIPG",
                "NEH Institutional Profile (Generated)",
                NEHInstitutionalProfileGenerated_v1_0.form_id,
                "e5a857cf-6514-40f6-919d-14a30be155db",
            ),
            (
                "E2E-EDSUPG",
                "ED SF424 Supplement (Generated)",
                EDSF424SupplementGenerated_v4_1.form_id,
                "f60a0521-5df2-43b8-b1d9-d2e80d922c90",
            ),
            (
                "E2E-SF424",
                "Application for Federal Assistance (SF-424)",
                SF424_v4_0.form_id,
                "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
            ),
            (
                "E2E-SF424G",
                "Application for Federal Assistance (SF-424) (Generated)",
                SF424Generated_v4_0.form_id,
                "0e79ba36-1deb-4806-aef5-9c99d4514310",
            ),
            (
                "E2E-SF424SHORT",
                "SF-424 Short Organizational",
                SF424Short_v3_0.form_id,
                "425c2ffe-6fbd-4852-ab72-b64467fe3df0",
            ),
            (
                "E2E-SF424SHORTG",
                "SF-424 Short Organizational (Generated)",
                SF424ShortGenerated_v3_0.form_id,
                "349938c3-85b2-44ab-bd38-2c6ffc3d9b91",
            ),
            (
                "E2E-SF424MANDATORYG",
                "SF424 Mandatory Form (Generated)",
                SF424MandatoryGenerated_v3_0.form_id,
                "a8350acc-77b5-448e-b78b-2fc0002a9c88",
            ),
            (
                "E2E-SF424BRRG",
                "Assurances for Non-Construction Programs (SF-424B - R & R) (Generated)",
                SF424BRRGenerated_v1_1.form_id,
                "44d8ef23-f7bb-4628-8f0a-77c2751a8aea",
            ),
            (
                "E2E-SF424BMANDG",
                "Assurances for Non-Construction Programs (SF-424B - Mandatory) (Generated)",
                SF424BMandatoryGenerated_v1_1.form_id,
                "52e85c6f-8685-4880-8096-e669e3f19d18",
            ),
            (
                "E2E-SF424BINDG",
                "Assurances for Non-Construction Programs (SF-424B Individual) (Generated)",
                SF424BIndividualGenerated_v1_1.form_id,
                "ed47f825-9c38-4249-a589-84df5552a985",
            ),
            (
                "E2E-SF424BG",
                "Assurances for Non-Construction Programs (SF-424B) (Generated)",
                SF424BGenerated_v1_1.form_id,
                "28119664-7c2a-483b-ac37-ab790657ce7b",
            ),
            (
                "E2E-SF424DMANDG",
                "Assurances for Construction Programs (SF-424D - Mandatory) (Generated)",
                SF424DMandatoryGenerated_v1_1.form_id,
                "18bb8a82-3c94-4ee6-a998-2d87bf3cc623",
            ),
            (
                "E2E-SF424DG",
                "Assurances for Construction Programs (SF-424D) (Generated)",
                SF424DGenerated_v1_1.form_id,
                "9e160b0d-5e3e-4780-869f-a2b162f9bb9e",
            ),
            (
                "E2E-SF424A",
                "Budget Information for Non-Construction Programs (SF-424A)",
                SF424a_v1_0.form_id,
                "6c25cd41-660e-473f-abff-654083b7795d",
            ),
            (
                "E2E-SF424B",
                "Assurances for Non-Construction Programs (SF-424B)",
                SF424b_v1_1.form_id,
                "dbd8b2c4-0d6b-48b6-9427-32ee7795f4d6",
            ),
            (
                "E2E-SF424C",
                "Budget Information for Construction Programs (SF-424C)",
                SF424c_v2_0.form_id,
                "a4c8e1f2-3b6d-4e91-8a2c-7f5b9d3e6a18",
            ),
            (
                "E2E-SF424D",
                "Assurances for Construction Programs (SF-424D)",
                SF424d_v1_1.form_id,
                "abd9bce9-2b9b-46b8-b814-2c5cb7c5e88b",
            ),
            (
                "E2E-SFLLL",
                "Disclosure of Lobbying Activities (SF-LLL)",
                SFLLL_v2_0.form_id,
                "f3e438ee-ff4c-475b-a058-8049aee9abda",
            ),
            (
                "E2E-NEHCS",
                "Supplementary Cover Sheet for NEH Grant Programs",
                SupplementaryNEHCoverSheet_v3_0.form_id,
                "b88287e2-7e2a-4c99-8ffe-30ab50c388ef",
            ),
        ]

        for prefix, form_label, form_id, opportunity_id in ISOLATED_FORM_OPPORTUNITIES:
            self._create_isolated_form_opportunity(
                prefix,
                form_label,
                form_id,
                uuid.UUID(opportunity_id),
            )

    def create_opportunity(
        self,
        data: OpportunityContainer,
        competitions: list[CompetitionContainer],
    ) -> None:
        # Check if opportunity already exists by number
        existing_opportunity = (
            self.db_session.execute(
                select(Opportunity).where(Opportunity.opportunity_number == data.opportunity_number)
            )
            .scalars()
            .first()
        )

        if existing_opportunity:
            logger.info(
                f"Skipping creating opportunity '{data.opportunity_number}' as it already exists",
                extra={
                    "opportunity_id": existing_opportunity.opportunity_id,
                    "opportunity_number": data.opportunity_number,
                },
            )
            self.increment(self.Metrics.OPPORTUNITY_ALREADY_EXIST_COUNT)
            self.backfill_competitions(existing_opportunity, data.opportunity_number, competitions)
            return

        logger.info(f"Creating opportunity for scenario '{data.opportunity_number}'")
        current_date = datetime_util.get_now_us_eastern_date()

        ### Opportunity
        opportunity = Opportunity(
            opportunity_id=data.opportunity_id,
            legacy_opportunity_id=random.randint(100_000_000, 999_999_999),
            opportunity_number=data.opportunity_number,
            opportunity_title=data.opportunity_title,
            agency_code=data.agency_code,
            category=data.category,
            is_draft=False,
        )
        self.db_session.add(opportunity)
        self.opportunities.append(opportunity)

        ### Opportunity Assistance Listing
        opportunity_assistance_listing = OpportunityAssistanceListing(
            opportunity=opportunity,
            legacy_opportunity_assistance_listing_id=random.randint(100_000_000, 999_999_999),
            assistance_listing_number=data.assistance_listing_number,
            program_title=data.program_title,
        )
        self.db_session.add(opportunity_assistance_listing)

        ### Opportunity Summary
        opportunity_summary = OpportunitySummary(
            opportunity=opportunity,
            legacy_opportunity_id=opportunity.legacy_opportunity_id,
            summary_description=data.summary_description,
            is_cost_sharing=data.is_cost_sharing,
            is_forecast=data.is_forecast,
            post_date=data.post_date if data.post_date else current_date,
            close_date=data.close_date,
            close_date_description=data.close_date_description,
            archive_date=data.archive_date,
            expected_number_of_awards=data.expected_number_of_awards,
            estimated_total_program_funding=data.estimated_total_program_funding,
            award_floor=data.award_floor,
            award_ceiling=data.award_ceiling,
            additional_info_url=data.additional_info_url,
            additional_info_url_description=data.additional_info_url_description,
            funding_category_description=data.funding_category_description,
            applicant_eligibility_description=data.applicant_eligibility_description,
            agency_contact_description=data.agency_contact_description,
            agency_email_address=data.agency_email_address,
            agency_email_address_description=data.agency_email_address_description,
            funding_instruments=data.funding_instruments,
            funding_categories=data.funding_categories,
            applicant_types=data.applicant_types,
        )
        self.db_session.add(opportunity_summary)

        ### Current Opportunity Summary
        current_opportunity_summary = CurrentOpportunitySummary(
            opportunity=opportunity,
            opportunity_summary=opportunity_summary,
            opportunity_status=data.opportunity_status,
        )
        self.db_session.add(current_opportunity_summary)

        ### Competition(s)
        for competition_number, comp_data in enumerate(competitions, start=1):
            self.create_competition(
                comp_data,
                opportunity,
                opportunity_assistance_listing,
                data.opportunity_number,
                competition_number,
            )

        ### Opportunity attachment
        file_name = data.opportunity_attachment_file_name
        if file_name:
            opportunity_attachment_id = uuid.uuid4()
            opp_attachment_s3_path = get_s3_attachment_path(
                file_name, opportunity_attachment_id, opportunity, self.s3_config
            )
            file_util.write_to_file(
                opp_attachment_s3_path, content=data.opportunity_attachment_contents
            )

            opportunity_attachment = OpportunityAttachment(
                attachment_id=opportunity_attachment_id,
                legacy_attachment_id=random.randint(100_000_000, 999_999_999),
                opportunity=opportunity,
                file_location=opp_attachment_s3_path,
                mime_type="text/plain",
                file_name=file_name,
                file_description="Fake NOFO file - automatically generated",
                file_size_bytes=1000,
            )
            self.db_session.add(opportunity_attachment)

        logger.info(
            f"Created opportunity '{data.opportunity_title}'",
            extra={"opportunity_id": opportunity.opportunity_id},
        )
        self.increment(self.Metrics.OPPORTUNITY_CREATED_COUNT)

    def backfill_previous_all_forms_opportunities(self) -> None:
        """ALL-forms opportunities from earlier days are never looked up again
        (the number has the date in it), so backfill their competitions here.
        """
        opportunities = self.db_session.scalars(
            select(Opportunity).where(
                Opportunity.opportunity_number.startswith(ALL_FORMS_OPPORTUNITY_NUMBER_PREFIX),
                Opportunity.competitions.any(
                    or_(
                        Competition.public_competition_id.is_(None),
                        Competition.competition_title.is_(None),
                    )
                ),
            )
        ).all()

        for opportunity in opportunities:
            if opportunity.opportunity_number:
                self.backfill_competitions(
                    opportunity, opportunity.opportunity_number, [CompetitionContainer()]
                )

    def backfill_competitions(
        self,
        opportunity: Opportunity,
        opportunity_number: str,
        competitions: list[CompetitionContainer],
    ) -> None:
        """Fill in a missing public competition ID or title on competitions
        created before we set them. Values that are already set are left alone.
        """
        existing_competitions = sorted(
            opportunity.competitions, key=lambda c: (c.created_at, c.competition_id)
        )
        for competition_number, competition in enumerate(existing_competitions, start=1):
            if competition.public_competition_id and competition.competition_title:
                continue

            comp_data = (
                competitions[competition_number - 1]
                if competition_number <= len(competitions)
                else CompetitionContainer()
            )
            if not competition.public_competition_id:
                competition.public_competition_id = build_public_competition_id(
                    opportunity_number, competition_number
                )
            if not competition.competition_title:
                competition.competition_title = build_competition_title(
                    opportunity_number, comp_data.competition_title
                )

            logger.info(
                "Backfilled competition",
                extra={
                    "opportunity_number": opportunity_number,
                    "competition_id": competition.competition_id,
                    "public_competition_id": competition.public_competition_id,
                },
            )
            self.increment(self.Metrics.COMPETITION_BACKFILLED_COUNT)

    def create_competition(
        self,
        comp_data: CompetitionContainer,
        opportunity: Opportunity,
        opportunity_assistance_listing: OpportunityAssistanceListing | None,
        opportunity_number: str,
        competition_number: int,
    ) -> None:
        """Create a competition with provided info"""

        competition = Competition(
            competition_id=uuid.uuid4(),
            opportunity=opportunity,
            public_competition_id=build_public_competition_id(
                opportunity_number, competition_number
            ),
            competition_title=build_competition_title(
                opportunity_number, comp_data.competition_title
            ),
            opening_date=comp_data.opening_date,
            closing_date=comp_data.closing_date,
            grace_period=comp_data.grace_period,
            contact_info=comp_data.contact_info,
            opportunity_assistance_listing=(
                opportunity_assistance_listing if comp_data.has_assistance_listing else None
            ),
            open_to_applicants=comp_data.open_to_applicants,
            is_simpler_grants_enabled=comp_data.is_simpler_grants_enabled,
        )
        self.db_session.add(competition)

        ### Competition Forms
        for form_id in comp_data.required_form_ids:
            competition_form = CompetitionForm(
                competition=competition, form_id=form_id, is_required=True
            )
            self.db_session.add(competition_form)

        for form_id in comp_data.optional_form_ids:
            competition_form = CompetitionForm(
                competition=competition, form_id=form_id, is_required=False
            )
            self.db_session.add(competition_form)

        ### Competition instructions
        file_name = comp_data.competition_instructions_file_name
        if file_name:
            instruction_id = uuid.uuid4()
            competition_instructions_s3_path = file_util.join(
                self.s3_config.public_files_bucket_path,
                "competitions",
                str(competition.competition_id),
                "instructions",
                str(instruction_id),
                file_name,
            )
            file_util.write_to_file(
                competition_instructions_s3_path,
                content=comp_data.competition_instructions_file_contents,
            )

            competition_instructions = CompetitionInstruction(
                competition_instruction_id=instruction_id,
                competition=competition,
                file_location=competition_instructions_s3_path,
                file_name=file_name,
            )
            self.db_session.add(competition_instructions)


@task_blueprint.cli.command(
    "build-automatic-opportunities", help="Utility to automatically create opportunities for forms"
)
@flask_db.with_db_session()
@ecs_background_task(task_name=JobType.BUILD_AUTOMATIC_OPPORTUNITIES)
def generate_opportunity_sql(db_session: db.Session) -> None:
    BuildAutomaticOpportunitiesTask(db_session).run()
