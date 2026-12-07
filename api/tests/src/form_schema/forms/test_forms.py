from datetime import datetime

import pytest

from src.form_schema.forms import (
    PHS398ResearchPlan_v5_0,
    PHSCareerDevelopmentGenerated_v6_0,
    PHSResearchTrainingGenerated_v5_0,
)
from src.form_schema.forms.nasa_other_project_information_generated import FORM as NASA_OPI
from src.form_schema.forms.research_and_related_other_project_information_generated import (
    FORM as OTHER_PROJECT_INFO,
)
from src.form_schema.forms.research_related_personal_data_generated import FORM as PERSONAL_DATA
from src.form_schema.forms.sbir_sttr_information_generated import FORM as SBIR_STTR

EXPECTED_FORM_DATA = {
    303: {
        "form_name": "NASA – Other Project Information",
        "omb_number": "2700-0092",
        "expiration_date": "09/30/2026",
    },
    787: {
        "form_name": "SBIR/STTR Information",
        "omb_number": "4040-0001",
        "expiration_date": "01/31/2029",
    },
    619: {
        "form_name": "Research And Related Other Project Information",
        "omb_number": "4040-0001",
        "expiration_date": "01/31/2029",
    },
    357: {
        "form_name": "Research & Related Personal Data",
        "omb_number": "4040-0001",
        "expiration_date": "01/31/2029",
    },
    845: {
        "form_name": "ED SF424 Supplement",
        "omb_number": "1894-0007",
        "expiration_date": "06/30/2029",
    },
    417: {
        "form_name": "NEH Institutional Profile",
        "omb_number": "3136-0134",
        "expiration_date": "10/31/2027",
    },
    827: {
        "form_name": "NSF Cover Page",
        "omb_number": "3145-0058",
        "expiration_date": "11/30/2026",
    },
    854: {
        "form_name": "NIFA Supplemental Information",
        "omb_number": "0524-0039",
        "expiration_date": "12/31/2028",
    },
    518: {
        "form_name": "Supplementary Cover Sheet for NEH State Councils",
        "omb_number": "3136-0134",
        "expiration_date": "10/31/2027",
    },
    833: {
        "form_name": "PHS Assignment Request Form",
        "omb_number": "0925-0001",
        "expiration_date": "12/31/2027",
    },
    713: {
        "form_name": "Application for Federal Assistance (SF-424)",
        "omb_number": "4040-0004",
        "expiration_date": "03/31/2029",
    },
    241: {
        "form_name": "Budget Information for Non-Construction Programs (SF-424A)",
        "omb_number": "4040-0006",
        "expiration_date": "06/30/2028",
    },
    238: {
        "form_name": "Assurances for Construction Programs (SF-424D)",
        "omb_number": "4040-0009",
        "expiration_date": "06/30/2028",
    },
    325: {
        "form_name": "Assurances for Non-Construction Programs (SF-424B - R & R)",
        "omb_number": "4040-0007",
        "expiration_date": "07/31/2028",
    },
    328: {
        "form_name": "Assurances for Non-Construction Programs (SF-424B - Mandatory)",
        "omb_number": "4040-0007",
        "expiration_date": "07/31/2028",
    },
    521: {
        "form_name": "Assurances for Non-Construction Programs (SF-424B Individual)",
        "omb_number": "4040-0007",
        "expiration_date": "07/31/2028",
    },
    329: {
        "form_name": "Assurances for Construction Programs (SF-424D - Mandatory)",
        "omb_number": "4040-0009",
        "expiration_date": "06/30/2028",
    },
    240: {
        "form_name": "Assurances for Non-Construction Programs (SF-424B)",
        "omb_number": "4040-0007",
        "expiration_date": "07/31/2028",
    },
    670: {
        "form_name": "Disclosure of Lobbying Activities (SF-LLL)",
        "omb_number": "4040-0013",
        "expiration_date": "06/30/2028",
    },
    255: {
        "form_name": "Grants.gov Lobbying Form",
        "omb_number": "4040-0013",
        "expiration_date": "06/30/2028",
    },
    542: {
        "form_name": "Other Narrative Attachments",
        "omb_number": None,
        "expiration_date": None,
    },
    541: {
        "form_name": "Project Abstract",
        "omb_number": "4040-0010",
        "expiration_date": "8/31/2029",
    },
    276: {
        "form_name": "CD511",
        "omb_number": None,
        "expiration_date": None,
    },
    773: {
        "form_name": "EPA Form 4700-4",
        "omb_number": "2030-0020",
        "expiration_date": "02/28/2029",
    },
    674: {
        "form_name": "EPA KEY CONTACTS FORM",
        "omb_number": "2030-0020",
        "expiration_date": "02/28/2029",
    },
    530: {
        "form_name": "Supplementary Cover Sheet for NEH Grant Programs",
        "omb_number": "3136-0134",
        "expiration_date": "10/31/2027",
    },
    539: {
        "form_name": "Project Narrative Attachment Form",
        "omb_number": None,
        "expiration_date": None,
    },
    543: {
        "form_name": "Budget Narrative Attachment Form",
        "omb_number": None,
        "expiration_date": None,
    },
    591: {
        "form_name": "Project Abstract Summary",
        "omb_number": "4040-0019",
        "expiration_date": "06/30/2028",
    },
    540: {
        "form_name": "Attachment Form",
        "omb_number": None,
        "expiration_date": None,
    },
    408: {
        "form_name": "Budget Information for Construction Programs (SF-424C)",
        "omb_number": "4040-0008",
        "expiration_date": "06/30/2028",
    },
    711: {
        "form_name": "Application for Federal Domestic Assistance-Short Organizational (SF-424)",
        "omb_number": "4040-0003",
        "expiration_date": "07/31/2028",
    },
    723: {
        "form_name": "PROJECT/PERFORMANCE SITE LOCATION(S)",
        "omb_number": "4040-0010",
        "expiration_date": "08/31/2029",
    },
    683: {
        "form_name": "KEY CONTACTS",
        "omb_number": "4040-0010",
        "expiration_date": "08/31/2029",
    },
    772: {
        "form_name": "Research & Related Senior/Key Person Profile",
        "omb_number": "4040-0001",
        "expiration_date": "01/31/2029",
    },
    774: {
        "form_name": "Research and Related Senior/Key Person Profile (Expanded)",
        "omb_number": "4040-0001",
        "expiration_date": "01/31/2029",
    },
    828: {
        "form_name": "NSF Senior/Key Person Profile (Expanded)",
        "omb_number": "3145-0058",
        "expiration_date": "11/30/2026",
    },
    314: {
        "form_name": (
            "NASA - Principal Investigator and Authorized Representative Supplemental Data Sheet"
        ),
        "omb_number": "2700-0092",
        "expiration_date": "11/30/2029",
    },
    668: {
        "form_name": "Application for Federal Domestic Assistance - Individual",
        "omb_number": "4040-0005",
        "expiration_date": "01/31/2029",
    },
    712: {
        "form_name": "SF424 Mandatory Form",
        "omb_number": "4040-0020",
        "expiration_date": "03/31/2029",
    },
    768: {
        "form_name": "Application for Federal Assistance (SF 424 R&R)",
        "omb_number": "4040-0001",
        "expiration_date": "01/31/2029",
    },
    769: {
        "form_name": "SF-424 R&R Multi-Project Cover",
        "omb_number": "4040-0001",
        "expiration_date": "01/31/2029",
    },
    306: {
        "form_name": "NSF Deviation Authorization",
        "omb_number": "3145-0058",
        "expiration_date": "11/30/2026",
    },
    700: {
        "form_name": "ASSURANCES AS TO LABOR STANDARDS",
        "omb_number": "3136-0134",
        "expiration_date": "10/31/2027",
    },
    648: {
        "form_name": "FRA F 30",
        "omb_number": "2130-0615",
        "expiration_date": "01/31/2028",
    },
    796: {
        "form_name": "AFRI Project Type",
        "omb_number": "0524-0039",
        "expiration_date": "08/31/2025",
    },
    308: {
        "form_name": "NSF Suggested Reviewers",
        "omb_number": "3145-0058",
        "expiration_date": "11/30/2026",
    },
    797: {
        "form_name": "PHS 398 Research Plan",
        "omb_number": "0925-0001",
        "expiration_date": "12/31/2027",
    },
    798: {
        "form_name": "PHS 398 Research Training Program Plan",
        "omb_number": "0925-0001",
        "expiration_date": "12/31/2027",
    },
    799: {
        "form_name": "PHS 398 Career Development Award Supplemental Form",
        "omb_number": "0925-0001",
        "expiration_date": "12/31/2027",
    },
}


def test_sf424_v4_0(sf424_v4_0):
    expected_values = EXPECTED_FORM_DATA.get(sf424_v4_0.legacy_form_id)
    assert sf424_v4_0.omb_number == expected_values["omb_number"]
    assert (
        sf424_v4_0.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )


def test_sf424_generated_v4_0(sf424_generated_v4_0):
    form = sf424_generated_v4_0
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_sf424_forms_have_distinct_instructions(sf424_v4_0, sf424_generated_v4_0):
    assert sf424_v4_0.form_instruction_id != sf424_generated_v4_0.form_instruction_id


def test_sf424_short_v3_0(sf424_short_v3_0):
    expected_values = EXPECTED_FORM_DATA.get(sf424_short_v3_0.legacy_form_id)
    assert sf424_short_v3_0.omb_number == expected_values["omb_number"]
    assert (
        sf424_short_v3_0.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )


def test_sf424_short_generated_v3_0(sf424_short_generated_v3_0):
    form = sf424_short_generated_v3_0
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_sf424_short_forms_have_distinct_instructions(sf424_short_v3_0, sf424_short_generated_v3_0):
    assert sf424_short_v3_0.form_instruction_id != sf424_short_generated_v3_0.form_instruction_id


def test_sf424a_v1_0(sf424a_v1_0):
    expected_values = EXPECTED_FORM_DATA.get(sf424a_v1_0.legacy_form_id)
    assert sf424a_v1_0.omb_number == expected_values["omb_number"]
    assert (
        sf424a_v1_0.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )


def test_sf424b_v1_1(sf424b_v1_1):
    expected_values = EXPECTED_FORM_DATA.get(sf424b_v1_1.legacy_form_id)
    assert sf424b_v1_1.omb_number == expected_values["omb_number"]
    assert (
        sf424b_v1_1.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )


def test_sf424c_v2_0(sf424c_v2_0):
    expected_values = EXPECTED_FORM_DATA.get(sf424c_v2_0.legacy_form_id)
    assert sf424c_v2_0.omb_number == expected_values["omb_number"]
    assert (
        sf424c_v2_0.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )


def test_sf424d_v1_1(sf424d_v1_1):
    expected_values = EXPECTED_FORM_DATA.get(sf424d_v1_1.legacy_form_id)
    assert sf424d_v1_1.omb_number == expected_values["omb_number"]
    assert (
        sf424d_v1_1.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )


def test_sflll_v2_0(sflll_v2_0):
    expected_values = EXPECTED_FORM_DATA.get(sflll_v2_0.legacy_form_id)
    assert sflll_v2_0.omb_number == expected_values["omb_number"]
    assert (
        sflll_v2_0.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )


def test_project_abstract_v1_2(project_abstract_v1_2):
    expected_values = EXPECTED_FORM_DATA.get(project_abstract_v1_2.legacy_form_id)
    assert project_abstract_v1_2.omb_number == expected_values["omb_number"]
    assert (
        project_abstract_v1_2.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )


def test_project_abstract_summary_v2_0(project_abstract_summary_v2_0):
    expected_values = EXPECTED_FORM_DATA.get(project_abstract_summary_v2_0.legacy_form_id)
    assert project_abstract_summary_v2_0.omb_number == expected_values["omb_number"]
    assert (
        project_abstract_summary_v2_0.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )


def test_project_narrative_attachment_v1_2(project_narrative_attachment_v1_2):
    expected_values = EXPECTED_FORM_DATA.get(project_narrative_attachment_v1_2.legacy_form_id)
    assert project_narrative_attachment_v1_2.omb_number == expected_values["omb_number"]
    assert project_narrative_attachment_v1_2.expiration_date is None
    assert expected_values["expiration_date"] is None


def test_budget_narrative_attachment_v1_2(budget_narrative_attachment_v1_2):
    expected_values = EXPECTED_FORM_DATA.get(budget_narrative_attachment_v1_2.legacy_form_id)
    assert budget_narrative_attachment_v1_2.omb_number == expected_values["omb_number"]
    assert budget_narrative_attachment_v1_2.expiration_date is None
    assert expected_values["expiration_date"] is None


def test_other_narrative_attachment_v1_2(other_narrative_attachment_v1_2):
    expected_values = EXPECTED_FORM_DATA.get(other_narrative_attachment_v1_2.legacy_form_id)
    assert other_narrative_attachment_v1_2.omb_number == expected_values["omb_number"]
    assert other_narrative_attachment_v1_2.expiration_date is None
    assert expected_values["expiration_date"] is None


def test_cd511_v1_1(cd511_v1_1):
    expected_values = EXPECTED_FORM_DATA.get(cd511_v1_1.legacy_form_id)
    assert cd511_v1_1.omb_number == expected_values["omb_number"]
    assert cd511_v1_1.expiration_date is None
    assert expected_values["expiration_date"] is None


def test_supplementary_neh_cover_sheet_v3_0(supplementary_neh_cover_sheet_v3_0):
    expected_values = EXPECTED_FORM_DATA.get(supplementary_neh_cover_sheet_v3_0.legacy_form_id)
    assert supplementary_neh_cover_sheet_v3_0.omb_number == expected_values["omb_number"]
    assert (
        supplementary_neh_cover_sheet_v3_0.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )


def test_gg_lobbying_form_v1_1(gg_lobbying_form_v1_1):
    expected_values = EXPECTED_FORM_DATA.get(gg_lobbying_form_v1_1.legacy_form_id)
    assert gg_lobbying_form_v1_1.omb_number == expected_values["omb_number"]
    assert (
        gg_lobbying_form_v1_1.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )


def test_epa_form_4700_4_v5_0(epa_form_4700_4_v5_0):
    expected_values = EXPECTED_FORM_DATA.get(epa_form_4700_4_v5_0.legacy_form_id)
    assert epa_form_4700_4_v5_0.omb_number == expected_values["omb_number"]
    assert (
        epa_form_4700_4_v5_0.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )


def test_epa_key_contact_v2_0(epa_key_contact_v2_0):
    expected_values = EXPECTED_FORM_DATA.get(epa_key_contact_v2_0.legacy_form_id)
    assert epa_key_contact_v2_0.omb_number == expected_values["omb_number"]
    assert (
        epa_key_contact_v2_0.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert epa_key_contact_v2_0.sgg_version == "1.0"


def test_epa_key_contact_generated_v2_0_has_instructions(epa_key_contact_generated_v2_0):
    # The hand-written form has no instructions to share; the generated one has its own.
    assert epa_key_contact_generated_v2_0.form_instruction_id is not None


def test_key_contacts_v2_0(key_contacts_v2_0):
    expected_values = EXPECTED_FORM_DATA.get(key_contacts_v2_0.legacy_form_id)
    assert key_contacts_v2_0.omb_number == expected_values["omb_number"]
    assert (
        key_contacts_v2_0.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert key_contacts_v2_0.sgg_version == "1.0"
    assert key_contacts_v2_0.form_instruction_id is not None


def test_key_contacts_forms_have_distinct_instructions(
    key_contacts_handwritten_v2_0, key_contacts_generated_v2_0
):
    assert (
        key_contacts_handwritten_v2_0.form_instruction_id
        != key_contacts_generated_v2_0.form_instruction_id
    )


def test_attachment_form_v1_2(attachment_form_v1_2):
    expected_values = EXPECTED_FORM_DATA.get(attachment_form_v1_2.legacy_form_id)
    assert attachment_form_v1_2.omb_number == expected_values["omb_number"]
    assert attachment_form_v1_2.expiration_date is None
    assert expected_values["expiration_date"] is None


def test_project_performance_site_location_v4_0(project_performance_site_location_v4_0):
    expected_values = EXPECTED_FORM_DATA.get(project_performance_site_location_v4_0.legacy_form_id)
    assert project_performance_site_location_v4_0.omb_number == expected_values["omb_number"]
    assert (
        project_performance_site_location_v4_0.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert project_performance_site_location_v4_0.sgg_version == "1.0"
    assert project_performance_site_location_v4_0.form_instruction_id is not None


def test_performance_sites_forms_have_distinct_instructions(
    project_performance_site_location_handwritten_v4_0, performance_sites_generated_v4_0
):
    assert (
        project_performance_site_location_handwritten_v4_0.form_instruction_id
        != performance_sites_generated_v4_0.form_instruction_id
    )


def test_rr_key_person_generated_v3_0(rr_key_person_generated_v3_0):
    expected_values = EXPECTED_FORM_DATA.get(rr_key_person_generated_v3_0.legacy_form_id)
    assert rr_key_person_generated_v3_0.omb_number == expected_values["omb_number"]
    assert (
        rr_key_person_generated_v3_0.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert rr_key_person_generated_v3_0.sgg_version == "1.0"
    assert rr_key_person_generated_v3_0.form_instruction_id is not None


def test_rr_key_person_expanded_generated_v4_0(rr_key_person_expanded_generated_v4_0):
    form = rr_key_person_expanded_generated_v4_0
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_nsf_key_person_expanded_generated_v3_3(nsf_key_person_expanded_generated_v3_3):
    form = nsf_key_person_expanded_generated_v3_3
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_nasa_pi_and_aor_generated_v1_0(nasa_pi_and_aor_generated_v1_0):
    form = nasa_pi_and_aor_generated_v1_0
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_sf424_individual_generated_v2_0(sf424_individual_generated_v2_0):
    form = sf424_individual_generated_v2_0
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_sf424_mandatory_generated_v3_0(sf424_mandatory_generated_v3_0):
    form = sf424_mandatory_generated_v3_0
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_sf424_r_r_generated_v5_0(sf424_r_r_generated_v5_0):
    form = sf424_r_r_generated_v5_0
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_sf424_r_r_multi_project_cover_generated_v4_0(
    sf424_r_r_multi_project_cover_generated_v4_0,
):
    form = sf424_r_r_multi_project_cover_generated_v4_0
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_nsf_deviation_authorization_v1_1(nsf_deviation_authorization_v1_1):
    form = nsf_deviation_authorization_v1_1
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.legacy_form_id == 306
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_renderer == "jsonforms"


def test_labor_standards_generated_v1_0(labor_standards_generated_v1_0):
    form = labor_standards_generated_v1_0
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_afri_project_type_generated_v2_0(afri_project_type_generated_v2_0):
    form = afri_project_type_generated_v2_0
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_fra_f_30_generated_v1_0(fra_f_30_generated_v1_0):
    form = fra_f_30_generated_v1_0
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_grants_gov_lobbying_generated_v1_1(grants_gov_lobbying_generated_v1_1):
    form = grants_gov_lobbying_generated_v1_1
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_cd511_generated_v1_1(cd511_generated_v1_1):
    form = cd511_generated_v1_1
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    # Use the DAT's name; the hand-written form shortens it to "CD511".
    assert form.form_name == "CD511 Form"
    assert form.omb_number == expected_values["omb_number"]
    assert form.expiration_date is None
    assert expected_values["expiration_date"] is None
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_phs_assignment_request_generated_v4_0(phs_assignment_request_generated_v4_0):
    form = phs_assignment_request_generated_v4_0
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_neh_state_councils_cover_sheet_generated_v1_0(
    neh_state_councils_cover_sheet_generated_v1_0,
):
    form = neh_state_councils_cover_sheet_generated_v1_0
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_nifa_supplemental_information_generated_v1_3(nifa_supplemental_information_generated_v1_3):
    form = nifa_supplemental_information_generated_v1_3
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_nsf_cover_page_generated_v2_3(nsf_cover_page_generated_v2_3):
    form = nsf_cover_page_generated_v2_3
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_neh_institutional_profile_generated_v1_0(neh_institutional_profile_generated_v1_0):
    form = neh_institutional_profile_generated_v1_0
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_ed_sf424_supplement_generated_v4_1(ed_sf424_supplement_generated_v4_1):
    form = ed_sf424_supplement_generated_v4_1
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_nsf_suggested_reviewers_v1_1(nsf_suggested_reviewers_v1_1):
    form = nsf_suggested_reviewers_v1_1
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_renderer == "jsonforms"


@pytest.mark.parametrize(
    ("form", "legacy_id"),
    [
        (PHS398ResearchPlan_v5_0, 797),
        (PHSCareerDevelopmentGenerated_v6_0, 799),
        (PHSResearchTrainingGenerated_v5_0, 798),
    ],
)
def test_phs_form_identity(form, legacy_id):
    expected = EXPECTED_FORM_DATA[legacy_id]
    assert form.legacy_form_id == legacy_id
    assert form.form_name == expected["form_name"]
    assert form.omb_number == expected["omb_number"]
    assert form.expiration_date == datetime.strptime(expected["expiration_date"], "%m/%d/%Y").date()
    assert form.sgg_version == "1.0"
    assert form.form_renderer == "jsonforms"


def test_sf424b_r_r_generated_v1_1(sf424b_r_r_generated_v1_1):
    form = sf424b_r_r_generated_v1_1
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_sf424b_mandatory_generated_v1_1(sf424b_mandatory_generated_v1_1):
    form = sf424b_mandatory_generated_v1_1
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_sf424b_individual_generated_v1_1(sf424b_individual_generated_v1_1):
    form = sf424b_individual_generated_v1_1
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_sf424b_generated_v1_1(sf424b_generated_v1_1):
    form = sf424b_generated_v1_1
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_sf424d_mandatory_generated_v1_1(sf424d_mandatory_generated_v1_1):
    form = sf424d_mandatory_generated_v1_1
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


def test_sf424d_generated_v1_1(sf424d_generated_v1_1):
    form = sf424d_generated_v1_1
    expected_values = EXPECTED_FORM_DATA.get(form.legacy_form_id)
    assert form.form_name == expected_values["form_name"]
    assert form.omb_number == expected_values["omb_number"]
    assert (
        form.expiration_date
        == datetime.strptime(expected_values["expiration_date"], "%m/%d/%Y").date()
    )
    assert form.sgg_version == "1.0"
    assert form.form_instruction_id is not None


@pytest.mark.parametrize(
    "form,legacy_id",
    [(PERSONAL_DATA, 357), (OTHER_PROJECT_INFO, 619), (SBIR_STTR, 787), (NASA_OPI, 303)],
)
def test_research_questionnaire_identity(form, legacy_id):
    expected = EXPECTED_FORM_DATA[legacy_id]
    assert form.legacy_form_id == legacy_id
    assert form.form_name == expected["form_name"]
    assert form.omb_number == expected["omb_number"]
    assert form.expiration_date == datetime.strptime(expected["expiration_date"], "%m/%d/%Y").date()
    assert form.sgg_version == "1.0"
    assert form.form_renderer == "jsonforms"
