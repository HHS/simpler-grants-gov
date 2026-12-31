"""Tests for Supplementary Cover Sheet for NEH State Councils XML generation.

The form is generated from forms/specs and writes its XML from a mapping shaped like the XML
(xml_mapping.json). There's no hand-written form to compare it with, so the XML is checked
against the XSD and pinned in a snapshot.

XSD Reference: https://apply07.grants.gov/apply/forms/schemas/SupplementaryCoverSheetforNEHStateCouncils-V1.0.xsd
"""

from pathlib import Path

import pytest
from lxml import etree as lxml_etree

from src.form_schema.forms import neh_state_councils_cover_sheet_generated
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.validation.xsd_validator import XSDValidator

_FORM_NS = "http://apply.grants.gov/forms/SupplementaryCoverSheetforNEHStateCouncils-V1.0"
_XSD = "SupplementaryCoverSheetforNEHStateCouncils-V1.0.xsd"
_SNAPSHOT_PATH = (
    Path(__file__).parent / "snapshots" / "supplementary_cover_sheet_for_neh_state_councils_1_0.xml"
)

# A supplement with three project fields.
_DATA = {
    "contacts": {"project_director": {"field_of_study": "Literature: American Literature"}},
    "applicant": {"type": "Cal Humanities"},
    "application": {"application_type": "Supplement", "prior_award_number": "SO-123456-26"},
    "classification": {
        "disciplines": [
            "Literature: American Literature",
            "History: U.S. History",
            "Arts: General",
        ]
    },
}

# A new application with only the required answers.
_NEW_APPLICATION = {
    "contacts": {"project_director": {"field_of_study": "Arts: General"}},
    "applicant": {"type": "Alabama Humanities Foundation"},
    "application": {"application_type": "New"},
    "classification": {"disciplines": ["History: U.S. History"]},
}


def _generate(data: dict) -> str:
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=data,
            transform_config=neh_state_councils_cover_sheet_generated.FORM_XML_TRANSFORM_RULES,
        )
    )
    assert response.success, response.error_message
    return response.xml_data


def _text(xml: str, path: str) -> str | None:
    root = lxml_etree.fromstring(xml.encode())
    element = root.find("/".join(f"{{{_FORM_NS}}}{part}" for part in path.split("/")))
    return None if element is None else element.text


class TestNEHStateCouncilsXMLGeneration:
    @pytest.mark.parametrize(
        ("element", "value"),
        [
            ("PDMajorField", "55"),
            ("ApplicationInfoGroup/ProjFieldCode", "55"),
            ("ApplicationInfoGroup/ProjFieldCode2", "4"),
            ("ApplicationInfoGroup/ProjFieldCode3", "117"),
        ],
    )
    def test_writes_field_label_as_neh_code(self, element, value):
        assert _text(_generate(_DATA), element) == value

    def test_leaves_out_project_fields_past_list_end(self):
        xml = _generate(_NEW_APPLICATION)
        assert _text(xml, "ApplicationInfoGroup/ProjFieldCode") is not None
        assert _text(xml, "ApplicationInfoGroup/ProjFieldCode2") is None
        assert _text(xml, "ApplicationInfoGroup/ProjFieldCode3") is None


class TestNEHStateCouncilsXSDValidation:
    @pytest.fixture
    def xsd_validator(self):
        xsd_dir = Path(__file__).parents[4] / "src/services/xml_generation/xsds"
        if not (xsd_dir / _XSD).exists():
            pytest.skip(f"{_XSD} not found. Run 'flask task fetch-xsds'.")
        return XSDValidator(xsd_dir)

    @pytest.mark.parametrize(
        "data", [_DATA, _NEW_APPLICATION], ids=["supplement", "new_application"]
    )
    def test_answered_form_is_valid(self, data, xsd_validator):
        result = xsd_validator.validate_xml(_generate(data), xsd_validator.xsd_dir / _XSD)
        assert result["valid"], result["error_message"]


class TestNEHStateCouncilsSnapshot:
    """Regression snapshot pinning the full generated XML.

    To regenerate after an intentional change, write `_generate(_DATA)` to the snapshot file.
    """

    def test_full_xml_matches_snapshot(self):
        assert _generate(_DATA) == _SNAPSHOT_PATH.read_text()
