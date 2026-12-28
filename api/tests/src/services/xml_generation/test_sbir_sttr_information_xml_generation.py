from copy import deepcopy
from pathlib import Path

import pytest
from lxml import etree

from src.form_schema.forms.sbir_sttr_information_generated import (
    FORM,
    FORM_JSON_SCHEMA,
    FORM_XML_TRANSFORM_RULES,
)
from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.utils.attachment_mapping import AttachmentInfo
from src.services.xml_generation.validation.xsd_validator import XSDValidator

UPLOAD = "00000000-0000-4000-8000-000000000787"

_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "sbir_sttr_information_3_0.xml"


def _validated_xml(answers: dict, uploads=None) -> str:
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=answers,
            transform_config=FORM_XML_TRANSFORM_RULES,
            attachment_mapping=uploads or {},
        )
    )
    assert response.success, response.error_message
    validator = XSDValidator(Path(__file__).parents[4] / "src/services/xml_generation/xsds")
    result = validator.validate_xml(
        response.xml_data, validator.xsd_dir / "SBIR_STTR_Information_3_0-V3.0.xsd"
    )
    assert result["valid"], result["error_message"]
    return response.xml_data


_REQUIRED_ONLY = FORM_JSON_SCHEMA["examples"][0]


def test_required_answers_match_xsd():
    assert validate_json_schema_for_form(_REQUIRED_ONLY, FORM) == []
    _validated_xml(_REQUIRED_ONLY)


def test_full_form_matches_snapshot():
    plan_id = "00000000-0000-4000-8000-000000000788"
    explanation_id = "00000000-0000-4000-8000-000000000789"
    answers = deepcopy(_REQUIRED_ONLY)
    answers["application"].update(
        agency="Other",
        other_agency="Example agency",
        application_type="Phase II",
        phase_i_letter_of_intent_number="LOI-17",
        agency_topic_subtopic="T123",
        commercialization_plan=plan_id,
    )
    answers["project"].update(
        federal_subcontracts={"answer": True, "laboratory_or_agency_names": "Example laboratory"},
        equivalent_federal_work={"answer": True, "agencies": "Example agency"},
        domestic_research={"answer": False, "explanation": explanation_id},
    )
    answers["program"].update(
        type="Both",
        phase_ii_awards_received=True,
        commercialization_history=UPLOAD,
        research_partner_uei="EXAMPLE12345",
        appointment_and_minimum_effort_certified=True,
        small_business_and_institution_work_shares_certified=True,
    )
    files = {UPLOAD: "history.pdf", plan_id: "plan.pdf", explanation_id: "explanation.pdf"}
    uploads = {
        key: AttachmentInfo(filename, "application/pdf", filename, "aeB1+6gdFwih51ijIRn3b8QYn24=")
        for key, filename in files.items()
    }
    assert validate_json_schema_for_form(answers, FORM) == []
    assert _validated_xml(answers, uploads) == _SNAPSHOT_PATH.read_text()


@pytest.mark.parametrize(
    ("program", "agency", "files_expected"),
    [("SBIR", "Other", True), ("STTR", "HHS", False), ("Both", "HHS", True)],
)
def test_xml_excludes_inactive_answers(program, agency, files_expected):
    answers = deepcopy(_REQUIRED_ONLY)
    answers["application"].update(agency=agency, other_agency="Example agency")
    answers["program"].update(
        type=program,
        research_partner_uei="EXAMPLE12345",
        appointment_and_minimum_effort_certified=True,
        small_business_and_institution_work_shares_certified=True,
        phase_ii_awards_received=True,
        commercialization_history=UPLOAD,
    )
    project = answers["project"]
    project["domestic_research"]["explanation"] = UPLOAD
    project["federal_subcontracts"]["laboratory_or_agency_names"] = "Former laboratory"
    project["equivalent_federal_work"]["agencies"] = "Former agency"
    assert validate_json_schema_for_form(answers, FORM) == []
    upload = AttachmentInfo(
        "history.pdf", "application/pdf", "history.pdf", "aeB1+6gdFwih51ijIRn3b8QYn24="
    )
    root = etree.fromstring(_validated_xml(answers, {UPLOAD: upload}).encode())
    assert root.findtext("{*}SBCControlID") == "001234567"
    assert root.findtext("{*}OtherAgency") == ("Example agency" if agency == "Other" else None)
    assert root.findtext("{*}SAMUEI") == ("EXAMPLE12345" if program != "SBIR" else None)
    for tag in ["SBIR_PhaseIIAwardsReceived", "SBIR_PDPIPrimarilyEmployed"]:
        assert (root.find("{*}" + tag) is not None) == (program != "STTR")
    for tag in ["STTR_PDPICommitment", "STTR_JointPerformancePercentage"]:
        assert (root.find("{*}" + tag) is not None) == (program != "SBIR")
    assert [e.text for e in root.findall(".//{*}FileName")] == (
        ["history.pdf"] if files_expected else []
    )
    for tag in [
        "NonDomesticPerformanceExplanation",
        "SubcontractorNames",
        "EquivalentProposalRecipients",
    ]:
        assert root.find("{*}" + tag) is None


@pytest.mark.parametrize(
    ("value", "valid"), [("1", True), ("999", True), ("0", False), ("1000", False), ("2.5", False)]
)
def test_employee_count_against_grants_gov_xsd(value, valid):
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=FORM_JSON_SCHEMA["examples"][0],
            transform_config=FORM_XML_TRANSFORM_RULES,
        )
    )
    assert response.success
    root = etree.fromstring(response.xml_data.encode())
    root.find("{*}NumberOfEmployees").text = value
    validator = XSDValidator(Path(__file__).parents[4] / "src/services/xml_generation/xsds")
    result = validator.validate_xml(
        etree.tostring(root, encoding="unicode"),
        validator.xsd_dir / "SBIR_STTR_Information_3_0-V3.0.xsd",
    )
    assert result["valid"] is valid
