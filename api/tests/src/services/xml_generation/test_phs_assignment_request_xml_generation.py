"""Tests for PHS Assignment Request Form XML generation.

The form is generated from forms/specs and writes its XML from a mapping shaped like the XML
(xml_mapping.json). There's no hand-written form to compare it with, so the XML is checked
against the XSD and pinned in a snapshot.

XSD Reference: https://apply07.grants.gov/apply/forms/schemas/PHS_AssignmentRequestForm_4_0-V4.0.xsd
"""

from pathlib import Path

import pytest
from lxml import etree as lxml_etree

from src.form_schema.forms import phs_assignment_request_generated
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.validation.xsd_validator import XSDValidator

_FORM_NS = "http://apply.grants.gov/forms/PHS_AssignmentRequestForm_4_0-V4.0"
_XSD = "PHS_AssignmentRequestForm_4_0-V4.0.xsd"
_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "phs_assignment_request_4_0.xml"

# Every question answered, with every list full.
_DATA = {
    "awarding_components": ["NCI", "NIAID", "NHLBI"],
    "study_sections": ["AIRT", "CAMP", "MEDI"],
    "rationale": "The project studies immune responses to tumors. We spoke with Dr. Lee.",
    "expertise_areas": [
        "Tumor immunology",
        "Immunotherapy",
        "Biostatistics",
        "Clinical trials",
        "Genomics",
    ],
    "reviewers_to_avoid": "Dr. Smith, who leads a competing trial.",
}

# One entry in one list.
_ONE_STUDY_SECTION = {"study_sections": ["AIRT"]}


def _generate(data: dict) -> str:
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=data,
            transform_config=phs_assignment_request_generated.FORM_XML_TRANSFORM_RULES,
        )
    )
    assert response.success, response.error_message
    return response.xml_data


def _text(xml: str, path: str) -> str | None:
    root = lxml_etree.fromstring(xml.encode())
    element = root.find("/".join(f"{{{_FORM_NS}}}{part}" for part in path.split("/")))
    return None if element is None else element.text


class TestPHSAssignmentRequestXMLGeneration:
    @pytest.mark.parametrize(
        ("element", "value"),
        [
            ("SuggestedAwardingComponent1", "NCI"),
            ("SuggestedAwardingComponent3", "NHLBI"),
            ("SuggestedStudySection2", "CAMP"),
            ("Expertise5", "Genomics"),
        ],
    )
    def test_writes_list_entry_to_numbered_element(self, element, value):
        assert _text(_generate(_DATA), element) == value

    def test_leaves_out_elements_past_list_end(self):
        xml = _generate(_ONE_STUDY_SECTION)
        assert _text(xml, "SuggestedStudySection1") == "AIRT"
        assert _text(xml, "SuggestedStudySection2") is None


class TestPHSAssignmentRequestXSDValidation:
    @pytest.fixture
    def xsd_validator(self):
        xsd_dir = Path(__file__).parents[4] / "src/services/xml_generation/xsds"
        if not (xsd_dir / _XSD).exists():
            pytest.skip(f"{_XSD} not found. Run 'flask task fetch-xsds'.")
        return XSDValidator(xsd_dir)

    @pytest.mark.parametrize(
        "data", [_DATA, _ONE_STUDY_SECTION, {}], ids=["full", "one_study_section", "empty"]
    )
    def test_answered_form_is_valid(self, data, xsd_validator):
        result = xsd_validator.validate_xml(_generate(data), xsd_validator.xsd_dir / _XSD)
        assert result["valid"], result["error_message"]


class TestPHSAssignmentRequestSnapshot:
    """Regression snapshot pinning the full generated XML.

    To regenerate after an intentional change, write `_generate(_DATA)` to the snapshot file.
    """

    def test_full_xml_matches_snapshot(self):
        assert _generate(_DATA) == _SNAPSHOT_PATH.read_text()
