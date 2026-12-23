import copy

import pytest

from src.db.models.competition_models import Form
from src.form_schema.forms import (
    AFRIProjectTypeGenerated_v2_0,
    AttachmentForm_v1_2,
    AttachmentsGenerated_v1_2,
    BudgetNarrativeAttachment_v1_2,
    BudgetNarrativeGenerated_v1_2,
    CD511_v1_1,
    CD511Generated_v1_1,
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
    PHSAssignmentRequestGenerated_v4_0,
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
)
from src.form_schema.jsonschema_resolver import resolve_jsonschema
from src.form_schema.jsonschema_validator import validate_json_schema_for_form


def setup_resolved_form(form: Form):
    """Setup a fully resolved form"""
    # do a copy so we aren't modifying a global form object
    copied_form = copy.deepcopy(form)
    copied_form.form_json_schema = resolve_jsonschema(form.form_json_schema)

    return copied_form


def validate_required(data: dict, expected_required_fields: list[str], form: Form):
    validation_issues = validate_json_schema_for_form(data, form)

    assert len(validation_issues) == len(expected_required_fields)
    for validation_issue in validation_issues:
        assert validation_issue.type == "required"
        assert validation_issue.field in expected_required_fields


def validate_min_length(data, expected_fields_to_error: list[str], form: Form):
    validation_issues = validate_json_schema_for_form(data, form)

    assert len(validation_issues) == len(expected_fields_to_error)
    for validation_issue in validation_issues:
        assert validation_issue.type == "minLength"
        assert validation_issue.field in expected_fields_to_error


def validate_max_length(data, expected_fields_to_error: list[str], form: Form):
    validation_issues = validate_json_schema_for_form(data, form)

    assert len(validation_issues) == len(expected_fields_to_error)
    for validation_issue in validation_issues:
        assert validation_issue.type == "maxLength"
        assert validation_issue.field in expected_fields_to_error


@pytest.fixture(scope="session")
def sf424_v4_0():
    return setup_resolved_form(SF424_v4_0)


@pytest.fixture(scope="session")
def sf424_generated_v4_0():
    return setup_resolved_form(SF424Generated_v4_0)


@pytest.fixture(scope="session")
def sf424_short_v3_0():
    return setup_resolved_form(SF424Short_v3_0)


@pytest.fixture(scope="session")
def sf424_short_generated_v3_0():
    return setup_resolved_form(SF424ShortGenerated_v3_0)


@pytest.fixture(scope="session")
def sf424a_v1_0():
    return setup_resolved_form(SF424a_v1_0)


@pytest.fixture(scope="session")
def sf424b_v1_1():
    return setup_resolved_form(SF424b_v1_1)


@pytest.fixture(scope="session")
def sf424c_v2_0():
    return setup_resolved_form(SF424c_v2_0)


@pytest.fixture(scope="session")
def sf424d_v1_1():
    return setup_resolved_form(SF424d_v1_1)


@pytest.fixture(scope="session")
def sflll_v2_0():
    return setup_resolved_form(SFLLL_v2_0)


@pytest.fixture(
    scope="session",
    params=[
        pytest.param(ProjectAbstract_v1_2, id="handwritten"),
        pytest.param(ProjectAbstractGenerated_v1_2, id="generated"),
    ],
)
def project_abstract_v1_2(request):
    return setup_resolved_form(request.param)


@pytest.fixture(
    scope="session",
    params=[
        pytest.param(ProjectAbstractSummary_v2_0, id="handwritten"),
        pytest.param(ProjectAbstractSummaryGenerated_v2_0, id="generated"),
    ],
)
def project_abstract_summary_v2_0(request):
    return setup_resolved_form(request.param)


@pytest.fixture(
    scope="session",
    params=[
        pytest.param(ProjectNarrativeAttachment_v1_2, id="handwritten"),
        pytest.param(ProjectNarrativeGenerated_v1_2, id="generated"),
    ],
)
def project_narrative_attachment_v1_2(request):
    """The hand-written form and the one generated from forms/specs."""
    return setup_resolved_form(request.param)


@pytest.fixture(
    scope="session",
    params=[
        pytest.param(BudgetNarrativeAttachment_v1_2, id="handwritten"),
        pytest.param(BudgetNarrativeGenerated_v1_2, id="generated"),
    ],
)
def budget_narrative_attachment_v1_2(request):
    return setup_resolved_form(request.param)


@pytest.fixture(
    scope="session",
    params=[
        pytest.param(OtherNarrativeAttachment_v1_2, id="handwritten"),
        pytest.param(OtherNarrativeGenerated_v1_2, id="generated"),
    ],
)
def other_narrative_attachment_v1_2(request):
    return setup_resolved_form(request.param)


@pytest.fixture(scope="session")
def cd511_v1_1():
    return setup_resolved_form(CD511_v1_1)


@pytest.fixture(scope="session")
def supplementary_neh_cover_sheet_v3_0():
    return setup_resolved_form(SupplementaryNEHCoverSheet_v3_0)


@pytest.fixture(scope="session")
def gg_lobbying_form_v1_1():
    return setup_resolved_form(GG_LobbyingForm_v1_1)


@pytest.fixture(scope="session")
def epa_form_4700_4_v5_0():
    return setup_resolved_form(EPA_FORM_4700_4_v5_0)


@pytest.fixture(
    scope="session",
    params=[
        pytest.param(EPA_KEY_CONTACT_v2_0, id="handwritten"),
        pytest.param(EPAKeyContactsGenerated_v2_0, id="generated"),
    ],
)
def epa_key_contact_v2_0(request):
    """Each EPA Key Contacts form: the hand-written one and the one generated from forms/specs."""
    return setup_resolved_form(request.param)


@pytest.fixture(scope="session")
def epa_key_contact_generated_v2_0():
    return setup_resolved_form(EPAKeyContactsGenerated_v2_0)


@pytest.fixture(
    scope="session",
    params=[
        pytest.param(KeyContacts_v2_0, id="handwritten"),
        pytest.param(KeyContactsGenerated_v2_0, id="generated"),
    ],
)
def key_contacts_v2_0(request):
    """Each Key Contacts form: the hand-written one and the one generated from forms/specs."""
    return setup_resolved_form(request.param)


@pytest.fixture(scope="session")
def key_contacts_handwritten_v2_0():
    return setup_resolved_form(KeyContacts_v2_0)


@pytest.fixture(scope="session")
def key_contacts_generated_v2_0():
    return setup_resolved_form(KeyContactsGenerated_v2_0)


@pytest.fixture(
    scope="session",
    params=[
        pytest.param(AttachmentForm_v1_2, id="handwritten"),
        pytest.param(AttachmentsGenerated_v1_2, id="generated"),
    ],
)
def attachment_form_v1_2(request):
    return setup_resolved_form(request.param)


@pytest.fixture(
    scope="session",
    params=[
        pytest.param(ProjectPerformanceSiteLocation_v4_0, id="handwritten"),
        pytest.param(PerformanceSitesGenerated_v4_0, id="generated"),
    ],
)
def project_performance_site_location_v4_0(request):
    """Each Performance Sites form: the hand-written one and the one generated from forms/specs."""
    return setup_resolved_form(request.param)


@pytest.fixture(scope="session")
def project_performance_site_location_handwritten_v4_0():
    return setup_resolved_form(ProjectPerformanceSiteLocation_v4_0)


@pytest.fixture(scope="session")
def performance_sites_generated_v4_0():
    return setup_resolved_form(PerformanceSitesGenerated_v4_0)


@pytest.fixture(scope="session")
def rr_key_person_generated_v3_0():
    return setup_resolved_form(RRKeyPersonGenerated_v3_0)


@pytest.fixture(scope="session")
def rr_key_person_expanded_generated_v4_0():
    return setup_resolved_form(RRKeyPersonExpandedGenerated_v4_0)


@pytest.fixture(scope="session")
def nsf_key_person_expanded_generated_v3_3():
    return setup_resolved_form(NSFKeyPersonExpandedGenerated_v3_3)


@pytest.fixture(scope="session")
def nasa_pi_and_aor_generated_v1_0():
    return setup_resolved_form(NasaPIAndAORGenerated_v1_0)


@pytest.fixture(scope="session")
def sf424_individual_generated_v2_0():
    return setup_resolved_form(SF424IndividualGenerated_v2_0)


@pytest.fixture(scope="session")
def sf424_mandatory_generated_v3_0():
    return setup_resolved_form(SF424MandatoryGenerated_v3_0)


@pytest.fixture(scope="session")
def sf424b_r_r_generated_v1_1():
    return setup_resolved_form(SF424BRRGenerated_v1_1)


@pytest.fixture(scope="session")
def sf424b_mandatory_generated_v1_1():
    return setup_resolved_form(SF424BMandatoryGenerated_v1_1)


@pytest.fixture(scope="session")
def sf424b_individual_generated_v1_1():
    return setup_resolved_form(SF424BIndividualGenerated_v1_1)


@pytest.fixture(scope="session")
def sf424b_generated_v1_1():
    return setup_resolved_form(SF424BGenerated_v1_1)


@pytest.fixture(scope="session")
def sf424d_mandatory_generated_v1_1():
    return setup_resolved_form(SF424DMandatoryGenerated_v1_1)


@pytest.fixture(scope="session")
def sf424d_generated_v1_1():
    return setup_resolved_form(SF424DGenerated_v1_1)


@pytest.fixture(scope="session")
def sf424_r_r_generated_v5_0():
    return setup_resolved_form(SF424RRGenerated_v5_0)


@pytest.fixture(scope="session")
def sf424_r_r_multi_project_cover_generated_v4_0():
    return setup_resolved_form(SF424RRMultiProjectCoverGenerated_v4_0)


@pytest.fixture(scope="session")
def nsf_deviation_authorization_v1_1():
    return setup_resolved_form(NSFDeviationAuthorization_v1_1)


@pytest.fixture(scope="session")
def labor_standards_generated_v1_0():
    return setup_resolved_form(LaborStandardsGenerated_v1_0)


@pytest.fixture(scope="session")
def fra_f_30_generated_v1_0():
    return setup_resolved_form(FRAF30Generated_v1_0)


@pytest.fixture(scope="session")
def grants_gov_lobbying_generated_v1_1():
    return setup_resolved_form(GGLobbyingGenerated_v1_1)


@pytest.fixture(scope="session")
def cd511_generated_v1_1():
    return setup_resolved_form(CD511Generated_v1_1)


@pytest.fixture(scope="session")
def afri_project_type_generated_v2_0():
    return setup_resolved_form(AFRIProjectTypeGenerated_v2_0)


@pytest.fixture(scope="session")
def phs_assignment_request_generated_v4_0():
    return setup_resolved_form(PHSAssignmentRequestGenerated_v4_0)


@pytest.fixture(scope="session")
def neh_state_councils_cover_sheet_generated_v1_0():
    return setup_resolved_form(NEHStateCouncilsGenerated_v1_0)


@pytest.fixture(scope="session")
def nifa_supplemental_information_generated_v1_3():
    return setup_resolved_form(NIFASupplementalInfoGenerated_v1_3)


@pytest.fixture(scope="session")
def nsf_cover_page_generated_v2_3():
    return setup_resolved_form(NSFCoverPageGenerated_v2_3)


@pytest.fixture(scope="session")
def neh_institutional_profile_generated_v1_0():
    return setup_resolved_form(NEHInstitutionalProfileGenerated_v1_0)


@pytest.fixture(scope="session")
def ed_sf424_supplement_generated_v4_1():
    return setup_resolved_form(EDSF424SupplementGenerated_v4_1)


@pytest.fixture(scope="session")
def nsf_suggested_reviewers_v1_1():
    return setup_resolved_form(NSFSuggestedReviewers_v1_1)


@pytest.fixture(scope="session")
def rr_personal_data_generated_v1_2():
    return setup_resolved_form(RRPersonalDataGenerated_v1_2)


@pytest.fixture(scope="session")
def rr_other_project_information_generated_v1_4():
    return setup_resolved_form(RROtherProjectInformationGenerated_v1_4)


@pytest.fixture(scope="session")
def sbir_sttr_information_generated_v3_0():
    return setup_resolved_form(SbirSttrInformationGenerated_v3_0)


@pytest.fixture(scope="session")
def nasa_other_project_information_generated_v1_0():
    return setup_resolved_form(NasaOtherProjectInformationGenerated_v1_0)
