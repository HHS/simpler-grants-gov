"""Tests for Assurances as to Labor Standards XML generation.

The form is generated from forms/specs and writes its XML from a mapping shaped like the XML
(xml_mapping.json). There's no hand-written form to compare it with, so the XML is checked
against the XSD and pinned in a snapshot.

XSD Reference: https://apply07.grants.gov/apply/forms/schemas/NEH_Labor_Standards-V1.0.xsd
"""

from pathlib import Path

import pytest
from lxml import etree as lxml_etree

from src.form_schema.forms import labor_standards_generated
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.validation.xsd_validator import XSDValidator

_FORM_NS = "http://apply.grants.gov/forms/NEH_Labor_Standards-V1.0"
_XSD = "NEH_Labor_Standards-V1.0.xsd"
_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "neh_labor_standards_1_0.xml"

# The institution's name, plus the signature and date Grants.gov fills in on submission.
_DATA = {
    "organization_name": "Lakeside Historical Society",
    "signature": "Pat Rivera",
    "date_signed": "2026-11-02",
}


def _generate(data: dict) -> str:
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=data,
            transform_config=labor_standards_generated.FORM_XML_TRANSFORM_RULES,
        )
    )
    assert response.success, response.error_message
    return response.xml_data


def _text(xml: str, element: str) -> str | None:
    found = lxml_etree.fromstring(xml.encode()).find(f"{{{_FORM_NS}}}{element}")
    return None if found is None else found.text


class TestLaborStandardsXMLGeneration:
    def test_writes_signature_as_representative_name(self):
        assert _text(_generate(_DATA), "RepresentativeName") == "Pat Rivera"

    def test_writes_date_signed_as_submitted_date(self):
        assert _text(_generate(_DATA), "SubmittedDate") == "2026-11-02"


class TestLaborStandardsXSDValidation:
    @pytest.fixture
    def xsd_validator(self):
        xsd_dir = Path(__file__).parents[4] / "src/services/xml_generation/xsds"
        if not (xsd_dir / _XSD).exists():
            pytest.skip(f"{_XSD} not found. Run 'flask task fetch-xsds'.")
        return XSDValidator(xsd_dir)

    def test_full_form_is_valid(self, xsd_validator):
        result = xsd_validator.validate_xml(_generate(_DATA), xsd_validator.xsd_dir / _XSD)
        assert result["valid"], result["error_message"]


class TestLaborStandardsSnapshot:
    """Regression snapshot pinning the full generated XML.

    To regenerate after an intentional change, write `_generate(_DATA)` to the snapshot file.
    """

    def test_full_xml_matches_snapshot(self):
        assert _generate(_DATA) == _SNAPSHOT_PATH.read_text()
