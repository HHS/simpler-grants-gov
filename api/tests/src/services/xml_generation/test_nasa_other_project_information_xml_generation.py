from pathlib import Path

import pytest
from lxml import etree

from src.form_schema.forms.nasa_other_project_information_generated import (
    FORM,
    FORM_JSON_SCHEMA,
    FORM_XML_TRANSFORM_RULES,
)
from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.utils.attachment_mapping import AttachmentInfo
from src.services.xml_generation.validation.xsd_validator import XSDValidator

_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "nasa_other_project_information_1_0.xml"
FILLED, MINIMAL = FORM_JSON_SCHEMA["examples"]
XSD_DIR = Path(__file__).parents[4] / "src/services/xml_generation/xsds"
F303 = XSD_DIR / "NASA_OtherProjectInformation-V1.0.xsd"


def generate_xml(answers, uploads=None):
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=answers,
            transform_config=FORM_XML_TRANSFORM_RULES,
            attachment_mapping=uploads or {},
        )
    )
    assert response.success, response.error_message
    return response.xml_data


def test_filled_form_maps_effort_and_preserves_attachment_order():
    slots = {
        "PSDataAttach": [(FILLED["program_specific_data"], "program.pdf")],
        "AppendAttach": list(
            zip(FILLED["appendices"], ["appendix-a.pdf", "appendix-b.pdf"], strict=True)
        ),
        "LetterEndorsAttach": [(FILLED["endorsement_letters"][0], "endorsement.pdf")],
        "IRBACUCLettersAttach": [(FILLED["irb_and_acuc_letters"][0], "oversight.pdf")],
    }
    uploads = {
        file_id: AttachmentInfo(
            filename, "application/pdf", filename, "aeB1+6gdFwih51ijIRn3b8QYn24="
        )
        for entries in slots.values()
        for file_id, filename in entries
    }

    xml = generate_xml(FILLED, uploads)
    assert xml == _SNAPSHOT_PATH.read_text()
    result = XSDValidator(XSD_DIR).validate_xml(xml, F303)
    assert result["valid"], result["error_message"]
    root = etree.fromstring(xml.encode())
    assert root.findtext(".//{*}FY1") == "2021"
    assert root.findtext(".//{*}FTE1") == "0.50"
    assert root.findtext(".//{*}FY2") == "2020"
    assert root.findtext(".//{*}FTE2") == "0"
    for element, entries in slots.items():
        assert [file.text for file in root.findall(f"{{*}}{element}/.//{{*}}FileName")] == [
            filename for _, filename in entries
        ]


def test_no_answers_exclude_previously_entered_followups():
    answers = {section: {**FILLED[section], **answer} for section, answer in MINIMAL.items()}
    xml = generate_xml(answers)
    result = XSDValidator(XSD_DIR).validate_xml(xml, F303)
    assert result["valid"], result["error_message"]
    root = etree.fromstring(xml.encode())
    assert root.findtext(".//{*}CivilServicePersonnel") == "N: No"
    assert root.findtext(".//{*}HistoricImpactQ") == "N: No"
    assert root.findtext(".//{*}InternationalParticipationQ") == "N: No"
    for tag in (
        "FYFTE1",
        "HistoricImpactEx",
        "InternationalParticipationFacility",
        "InternationalParticipatioEx",
    ):
        assert root.find(f".//{{*}}{tag}") is None


@pytest.mark.parametrize(("year", "valid"), [("2006", True), ("2021", True), ("2022", False)])
def test_fiscal_year_matches_published_f303_limits(year, valid):
    answers = {
        **MINIMAL,
        "civil_service": {
            "answer": True,
            "fiscal_year1": year,
            "full_time_equivalents1": "0",
        },
    }
    schema_errors = validate_json_schema_for_form(answers, FORM)
    assert [(issue.type, issue.field) for issue in schema_errors] == (
        [] if valid else [("enum", "$.civil_service.fiscal_year1")]
    )

    xml = generate_xml(answers)
    assert etree.fromstring(xml.encode()).findtext(".//{*}FY1") == year
    result = XSDValidator(XSD_DIR).validate_xml(xml, F303)
    assert result["valid"] is valid, result["error_message"]
    if not valid:
        assert "XsdEnumerationFacets" in result["error_message"]
        assert "/NASA_OtherProjectInformation:FY1" in result["error_message"]


@pytest.mark.parametrize(
    ("fte", "valid"), [("0", True), ("99999.99", True), ("-1", False), ("100000", False)]
)
def test_civil_service_effort_matches_published_f303_bounds(fte, valid):
    answers = {
        **MINIMAL,
        "civil_service": {
            "answer": True,
            "fiscal_year1": "2021",
            "full_time_equivalents1": fte,
        },
    }
    schema_errors = validate_json_schema_for_form(answers, FORM)
    assert [(issue.type, issue.field) for issue in schema_errors] == (
        [] if valid else [("pattern", "$.civil_service.full_time_equivalents1")]
    )

    xml = generate_xml(answers)
    assert etree.fromstring(xml.encode()).findtext(".//{*}FTE1") == fte
    result = XSDValidator(XSD_DIR).validate_xml(xml, F303)
    assert result["valid"] is valid, result["error_message"]
    if not valid:
        assert "/NASA_OtherProjectInformation:FTE1" in result["error_message"]


def test_required_answers_match_xsd():
    result = XSDValidator(XSD_DIR).validate_xml(generate_xml(MINIMAL), F303)
    assert result["valid"], result["error_message"]


ROLES = ["PI", "Co-I", "Collaborator", "Equipment", "Facility"]


@pytest.mark.parametrize("selection", [[role] for role in ROLES] + [ROLES[::-1]])
def test_selected_roles_write_only_their_own_yes_elements(selection):
    answers = {
        **MINIMAL,
        "project_international_participation": {
            "answer": True,
            "roles": selection,
            "explanation": "International partners will take part in the project.",
        },
    }
    assert validate_json_schema_for_form(answers, FORM) == []
    xml = generate_xml(answers)
    result = XSDValidator(XSD_DIR).validate_xml(xml, F303)
    assert result["valid"], result["error_message"]
    root = etree.fromstring(xml.encode())
    for role in ROLES:
        assert root.findtext(f".//{{*}}InternationalParticipation{role}") == (
            "Y: Yes" if role in selection else None
        )


def test_skipping_years_preserves_the_sixth_fiscal_year_and_effort():
    answers = {
        **MINIMAL,
        "civil_service": {
            "answer": True,
            "fiscal_year1": "2016",
            "full_time_equivalents1": "0.50",
            "fiscal_year6": "2021",
            "full_time_equivalents6": "0",
        },
    }
    assert validate_json_schema_for_form(answers, FORM) == []
    xml = generate_xml(answers)
    result = XSDValidator(XSD_DIR).validate_xml(xml, F303)
    assert result["valid"], result["error_message"]
    root = etree.fromstring(xml.encode())
    assert root.findtext(".//{*}FYFTE6/{*}FY6") == "2021"
    assert root.findtext(".//{*}FYFTE6/{*}FTE6") == "0"
    for year in range(2, 6):
        assert root.find(f".//{{*}}FYFTE{year}") is None
