"""Tests for AFRI Project Type XML generation.

The form is generated from forms/specs and writes its XML from a mapping shaped like the XML
(xml_mapping.json). There's no hand-written form to compare it with, so the XML is checked
against the XSD and pinned in a snapshot.

XSD Reference: https://apply07.grants.gov/apply/forms/schemas/AFRI_Project_Type_2_0-V2.0.xsd
"""

from pathlib import Path

import pytest
from lxml import etree as lxml_etree

from src.form_schema.forms import afri_project_type_generated
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.validation.xsd_validator import XSDValidator

_FORM_NS = "http://apply.grants.gov/forms/AFRI_Project_Type_2_0-V2.0"
_XSD = "AFRI_Project_Type_2_0-V2.0.xsd"
_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "afri_project_type_2_0.xml"

# Every question answered.
_DATA = {
    "project_type": "Research",
    "grant": {
        "type": "Food and Agriculture Science Enhancement (FASE)",
        "fase_type": "Strengthening",
        "strengthening_type": "Strengthening Seed",
    },
}

# Only the answers the form requires.
_REQUIRED_ONLY = {"project_type": "Integrated", "grant": {"type": "Standard"}}

_OTHER_GRANT = {
    "project_type": "Extension",
    "grant": {"type": "Other", "other_description": "Food Safety Outreach"},
}


def _generate(data: dict) -> str:
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=data,
            transform_config=afri_project_type_generated.FORM_XML_TRANSFORM_RULES,
        )
    )
    assert response.success, response.error_message
    return response.xml_data


def _text(xml: str, path: str) -> str | None:
    root = lxml_etree.fromstring(xml.encode())
    element = root.find("/".join(f"{{{_FORM_NS}}}{part}" for part in path.split("/")))
    return None if element is None else element.text


class TestAFRIProjectTypeXMLGeneration:
    def test_writes_grant_types_inside_group(self):
        xml = _generate(_DATA)
        assert _text(xml, "GrantType_Group/FASEType") == "Strengthening"
        assert _text(xml, "GrantType_Group/StrengtheningType") == "Strengthening Seed"

    def test_writes_other_description(self):
        xml = _generate(_OTHER_GRANT)
        assert _text(xml, "GrantType_Group/OtherDescription") == "Food Safety Outreach"

    def test_leaves_out_unanswered_fase_type(self):
        xml = _generate(_REQUIRED_ONLY)
        assert _text(xml, "GrantType_Group/FASEType") is None


class TestAFRIProjectTypeXSDValidation:
    @pytest.fixture
    def xsd_validator(self):
        xsd_dir = Path(__file__).parents[4] / "src/services/xml_generation/xsds"
        if not (xsd_dir / _XSD).exists():
            pytest.skip(f"{_XSD} not found. Run 'flask task fetch-xsds'.")
        return XSDValidator(xsd_dir)

    @pytest.mark.parametrize(
        "data", [_DATA, _REQUIRED_ONLY, _OTHER_GRANT], ids=["fase", "required_only", "other"]
    )
    def test_answered_form_is_valid(self, data, xsd_validator):
        result = xsd_validator.validate_xml(_generate(data), xsd_validator.xsd_dir / _XSD)
        assert result["valid"], result["error_message"]


class TestAFRIProjectTypeSnapshot:
    """Regression snapshot pinning the full generated XML.

    To regenerate after an intentional change, write `_generate(_DATA)` to the snapshot file.
    """

    def test_full_xml_matches_snapshot(self):
        assert _generate(_DATA) == _SNAPSHOT_PATH.read_text()
