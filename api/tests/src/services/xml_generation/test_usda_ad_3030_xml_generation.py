"""Tests for USDA AD-3030 XML generation.

The form is generated from forms/specs and writes its XML from a mapping shaped like the XML
(xml_mapping.json). There's no hand-written form to compare it with, so the XML is checked
against the XSD and pinned in a snapshot.

XSD Reference: https://apply07.grants.gov/apply/forms/schemas/AD_3030_2_0-V2.0.xsd
"""

from pathlib import Path

import pytest
from lxml import etree as lxml_etree

from src.form_schema.forms import usda_ad_3030_generated
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.validation.xsd_validator import XSDValidator

_FORM_NS = "http://apply.grants.gov/forms/AD_3030_2_0-V2.0"
_XSD = "AD_3030_2_0-V2.0.xsd"
_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "usda_ad_3030_2_0.xml"

# Every question answered, plus the signature and date Grants.gov fills in on submission.
_DATA = {
    "organization_name": "Prairie Grain Cooperative, Inc.",
    "applicant_address": "100 Elevator Road, Ames, IA 50011",
    "tax_id_number": "6789",
    "applicant_felony": False,
    "unpaid_federal_tax": True,
    "signer": {
        "title": "Chief Financial Officer",
        "signature": "Jordan Park",
        "date_signed": "2026-11-02",
    },
}


def _generate(data: dict) -> str:
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=data,
            transform_config=usda_ad_3030_generated.FORM_XML_TRANSFORM_RULES,
        )
    )
    assert response.success, response.error_message
    return response.xml_data


def _text(xml: str, element: str) -> str | None:
    found = lxml_etree.fromstring(xml.encode()).find(f"{{{_FORM_NS}}}{element}")
    return None if found is None else found.text


class TestUSDAAD3030XMLGeneration:
    @pytest.mark.parametrize(
        ("element", "expected"),
        [("ApplicantFelony", "N: No"), ("UnpaidFederalTax", "Y: Yes")],
    )
    def test_writes_answer_as_yes_or_no(self, element, expected):
        assert _text(_generate(_DATA), element) == expected

    def test_writes_signer_title(self):
        assert _text(_generate(_DATA), "Title") == "Chief Financial Officer"


class TestUSDAAD3030XSDValidation:
    @pytest.fixture
    def xsd_validator(self):
        xsd_dir = Path(__file__).parents[4] / "src/services/xml_generation/xsds"
        if not (xsd_dir / _XSD).exists():
            pytest.skip(f"{_XSD} not found. Run 'flask task fetch-xsds'.")
        return XSDValidator(xsd_dir)

    def test_full_form_is_valid(self, xsd_validator):
        result = xsd_validator.validate_xml(_generate(_DATA), xsd_validator.xsd_dir / _XSD)
        assert result["valid"], result["error_message"]


class TestUSDAAD3030Snapshot:
    """Regression snapshot pinning the full generated XML.

    To regenerate after an intentional change, write `_generate(_DATA)` to the snapshot file.
    """

    def test_full_xml_matches_snapshot(self):
        assert _generate(_DATA) == _SNAPSHOT_PATH.read_text()
