import logging

from src.db.models.competition_models import Form

from ..registry.form_template_registry import form_template_registry
from .afri_project_type_generated import FORM as AFRIProjectTypeGenerated_v2_0
from .attachment_form import AttachmentForm_v1_2
from .attachments_generated import FORM as AttachmentsGenerated_v1_2
from .budget_narrative_attachment import BudgetNarrativeAttachment_v1_2
from .budget_narrative_generated import FORM as BudgetNarrativeGenerated_v1_2
from .cd511 import CD511_v1_1
from .cd511_generated import FORM as CD511Generated_v1_1
from .ed_abstract_form_generated import FORM as EDAbstractGenerated_v1_1
from .ed_sf424_supplement_generated import FORM as EDSF424SupplementGenerated_v4_1
from .epa_form_4700_4 import EPA_FORM_4700_4_v5_0
from .epa_key_contacts import EPA_KEY_CONTACT_v2_0
from .epa_key_contacts_generated import FORM as EPAKeyContactsGenerated_v2_0
from .fra_f_30_generated import FORM as FRAF30Generated_v1_0
from .gg_lobbying_form import GG_LobbyingForm_v1_1
from .grants_gov_lobbying_generated import FORM as GGLobbyingGenerated_v1_1
from .key_contacts import KeyContacts_v2_0
from .key_contacts_generated import FORM as KeyContactsGenerated_v2_0
from .labor_standards_generated import FORM as LaborStandardsGenerated_v1_0
from .nasa_other_project_information_generated import (
    FORM as NasaOtherProjectInformationGenerated_v1_0,
)
from .nasa_pi_and_aor_generated import FORM as NasaPIAndAORGenerated_v1_0
from .neh_institutional_profile_generated import FORM as NEHInstitutionalProfileGenerated_v1_0
from .neh_state_councils_cover_sheet_generated import FORM as NEHStateCouncilsGenerated_v1_0
from .nifa_supplemental_information_generated import FORM as NIFASupplementalInfoGenerated_v1_3
from .nsf_cover_page_generated import FORM as NSFCoverPageGenerated_v2_3
from .nsf_deviation_authorization_generated import FORM as NSFDeviationAuthorization_v1_1
from .nsf_key_person_expanded_generated import FORM as NSFKeyPersonExpandedGenerated_v3_3
from .nsf_suggested_reviewers_generated import FORM as NSFSuggestedReviewers_v1_1
from .other_narrative_attachment import OtherNarrativeAttachment_v1_2
from .other_narrative_generated import FORM as OtherNarrativeGenerated_v1_2
from .performance_sites_generated import FORM as PerformanceSitesGenerated_v4_0
from .phs_398_career_development_award_supplemental_form_generated import (
    FORM as PHSCareerDevelopmentGenerated_v6_0,
)
from .phs_398_research_plan_generated import FORM as PHS398ResearchPlan_v5_0
from .phs_398_research_training_program_plan_generated import (
    FORM as PHSResearchTrainingGenerated_v5_0,
)
from .phs_assignment_request_generated import FORM as PHSAssignmentRequestGenerated_v4_0
from .project_abstract import ProjectAbstract_v1_2
from .project_abstract_generated import FORM as ProjectAbstractGenerated_v1_2
from .project_abstract_summary import ProjectAbstractSummary_v2_0
from .project_abstract_summary_generated import FORM as ProjectAbstractSummaryGenerated_v2_0
from .project_narrative_attachment import ProjectNarrativeAttachment_v1_2
from .project_narrative_generated import FORM as ProjectNarrativeGenerated_v1_2
from .project_performance_site_location import ProjectPerformanceSiteLocation_v4_0
from .research_and_related_other_project_information_generated import (
    FORM as RROtherProjectInformationGenerated_v1_4,
)
from .research_related_personal_data_generated import FORM as RRPersonalDataGenerated_v1_2
from .rr_key_person_expanded_generated import FORM as RRKeyPersonExpandedGenerated_v4_0
from .rr_key_person_generated import FORM as RRKeyPersonGenerated_v3_0
from .sbir_sttr_information_generated import FORM as SbirSttrInformationGenerated_v3_0
from .sf424 import SF424_v4_0
from .sf424_generated import FORM as SF424Generated_v4_0
from .sf424_individual_generated import FORM as SF424IndividualGenerated_v2_0
from .sf424_mandatory_generated import FORM as SF424MandatoryGenerated_v3_0
from .sf424_r_r_generated import FORM as SF424RRGenerated_v5_0
from .sf424_r_r_multi_project_cover_generated import FORM as SF424RRMultiProjectCoverGenerated_v4_0
from .sf424_short import SF424Short_v3_0
from .sf424_short_generated import FORM as SF424ShortGenerated_v3_0
from .sf424a import SF424a_v1_0
from .sf424b import SF424b_v1_1
from .sf424b_generated import FORM as SF424BGenerated_v1_1
from .sf424b_individual_generated import FORM as SF424BIndividualGenerated_v1_1
from .sf424b_mandatory_generated import FORM as SF424BMandatoryGenerated_v1_1
from .sf424b_r_r_generated import FORM as SF424BRRGenerated_v1_1
from .sf424c import SF424c_v2_0
from .sf424d import SF424d_v1_1
from .sf424d_generated import FORM as SF424DGenerated_v1_1
from .sf424d_mandatory_generated import FORM as SF424DMandatoryGenerated_v1_1
from .sflll import SFLLL_v2_0
from .supplementary_neh_cover_sheet import SupplementaryNEHCoverSheet_v3_0

logger = logging.getLogger(__name__)

_ALL_FORMS: list[Form] = [
    SF424_v4_0,
    SF424Short_v3_0,
    SF424a_v1_0,
    SF424b_v1_1,
    SF424c_v2_0,
    SF424d_v1_1,
    SFLLL_v2_0,
    ProjectAbstractSummary_v2_0,
    ProjectAbstract_v1_2,
    BudgetNarrativeAttachment_v1_2,
    ProjectNarrativeAttachment_v1_2,
    OtherNarrativeAttachment_v1_2,
    AttachmentForm_v1_2,
    CD511_v1_1,
    SupplementaryNEHCoverSheet_v3_0,
    GG_LobbyingForm_v1_1,
    EPA_FORM_4700_4_v5_0,
    EPA_KEY_CONTACT_v2_0,
    KeyContacts_v2_0,
    ProjectPerformanceSiteLocation_v4_0,
    KeyContactsGenerated_v2_0,
    EPAKeyContactsGenerated_v2_0,
    PerformanceSitesGenerated_v4_0,
    RRKeyPersonGenerated_v3_0,
    RRKeyPersonExpandedGenerated_v4_0,
    ProjectAbstractSummaryGenerated_v2_0,
    NSFDeviationAuthorization_v1_1,
    NSFKeyPersonExpandedGenerated_v3_3,
    NSFSuggestedReviewers_v1_1,
    AttachmentsGenerated_v1_2,
    ProjectNarrativeGenerated_v1_2,
    BudgetNarrativeGenerated_v1_2,
    OtherNarrativeGenerated_v1_2,
    ProjectAbstractGenerated_v1_2,
    PHS398ResearchPlan_v5_0,
    EDAbstractGenerated_v1_1,
    PHSCareerDevelopmentGenerated_v6_0,
    PHSResearchTrainingGenerated_v5_0,
    NasaPIAndAORGenerated_v1_0,
    SF424IndividualGenerated_v2_0,
    SF424ShortGenerated_v3_0,
    SF424MandatoryGenerated_v3_0,
    SF424Generated_v4_0,
    SF424RRGenerated_v5_0,
    SF424RRMultiProjectCoverGenerated_v4_0,
    SF424BRRGenerated_v1_1,
    SF424BMandatoryGenerated_v1_1,
    SF424BIndividualGenerated_v1_1,
    SF424BGenerated_v1_1,
    SF424DMandatoryGenerated_v1_1,
    SF424DGenerated_v1_1,
    LaborStandardsGenerated_v1_0,
    FRAF30Generated_v1_0,
    GGLobbyingGenerated_v1_1,
    CD511Generated_v1_1,
    NasaOtherProjectInformationGenerated_v1_0,
    RROtherProjectInformationGenerated_v1_4,
    SbirSttrInformationGenerated_v3_0,
    RRPersonalDataGenerated_v1_2,
    AFRIProjectTypeGenerated_v2_0,
    PHSAssignmentRequestGenerated_v4_0,
    NEHStateCouncilsGenerated_v1_0,
    NIFASupplementalInfoGenerated_v1_3,
    NSFCoverPageGenerated_v2_3,
    NEHInstitutionalProfileGenerated_v1_0,
    EDSF424SupplementGenerated_v4_1,
]

# Forms generated from forms/specs that mirror a hand-written form still in _ALL_FORMS.
# Each shares its hand-written form's name, so the two can't sit in one competition.
# A form leaves this list when it replaces the hand-written form it mirrors. A generated
# form with no hand-written twin is listed too, so the all-forms competitions don't change
# until it's reviewed.
GENERATED_FORMS: list[Form] = [
    KeyContactsGenerated_v2_0,
    EPAKeyContactsGenerated_v2_0,
    PerformanceSitesGenerated_v4_0,
    RRKeyPersonGenerated_v3_0,
    RRKeyPersonExpandedGenerated_v4_0,
    ProjectAbstractSummaryGenerated_v2_0,
    NSFDeviationAuthorization_v1_1,
    NSFKeyPersonExpandedGenerated_v3_3,
    NSFSuggestedReviewers_v1_1,
    AttachmentsGenerated_v1_2,
    ProjectNarrativeGenerated_v1_2,
    BudgetNarrativeGenerated_v1_2,
    OtherNarrativeGenerated_v1_2,
    ProjectAbstractGenerated_v1_2,
    PHS398ResearchPlan_v5_0,
    EDAbstractGenerated_v1_1,
    PHSCareerDevelopmentGenerated_v6_0,
    PHSResearchTrainingGenerated_v5_0,
    NasaPIAndAORGenerated_v1_0,
    SF424IndividualGenerated_v2_0,
    SF424ShortGenerated_v3_0,
    SF424MandatoryGenerated_v3_0,
    SF424Generated_v4_0,
    SF424RRGenerated_v5_0,
    SF424RRMultiProjectCoverGenerated_v4_0,
    SF424BRRGenerated_v1_1,
    SF424BMandatoryGenerated_v1_1,
    SF424BIndividualGenerated_v1_1,
    SF424BGenerated_v1_1,
    SF424DMandatoryGenerated_v1_1,
    SF424DGenerated_v1_1,
    LaborStandardsGenerated_v1_0,
    FRAF30Generated_v1_0,
    GGLobbyingGenerated_v1_1,
    CD511Generated_v1_1,
    NasaOtherProjectInformationGenerated_v1_0,
    RROtherProjectInformationGenerated_v1_4,
    SbirSttrInformationGenerated_v3_0,
    RRPersonalDataGenerated_v1_2,
    AFRIProjectTypeGenerated_v2_0,
    PHSAssignmentRequestGenerated_v4_0,
    NEHStateCouncilsGenerated_v1_0,
    NIFASupplementalInfoGenerated_v1_3,
    NSFCoverPageGenerated_v2_3,
    NEHInstitutionalProfileGenerated_v1_0,
    EDSF424SupplementGenerated_v4_1,
]


def init_form_registry() -> None:
    logger.info("Registering forms")
    if len(form_template_registry.get_all()) == 0:
        for _form in _ALL_FORMS:
            form_template_registry.register(_form, major_version=1)

        logger.info("Finished registering forms")


def get_active_forms() -> list[Form]:
    """Get all active forms."""
    return form_template_registry.get_all()


def get_forms_for_all_forms_competition(forms: list[Form]) -> list[Form]:
    """The forms a competition offering every form should include.

    Leaves out GENERATED_FORMS: listed beside the hand-written form it mirrors, each would
    show up as a second row with the same name. Each generated form gets a competition of
    its own instead.
    """
    generated_ids = {form.form_id for form in GENERATED_FORMS}
    return [form for form in forms if form.form_id not in generated_ids]
