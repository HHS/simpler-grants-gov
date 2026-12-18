"""Tests for SF-424B assurances XML generation.

The form is generated from forms/specs and writes its XML from a mapping shaped like the XML
(xml_mapping.json). The hand-written form's XML is tested in test_sf424b_xml_generation.py;
this checks the generated form's XML against the XSD and pins it in a snapshot.

XSD Reference: https://apply07.grants.gov/apply/forms/schemas/SF424B-V1.1.xsd
"""

from pathlib import Path

import pytest
from lxml import etree as lxml_etree

from src.form_schema.forms import sf424b_generated
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.validation.xsd_validator import XSDValidator

_FORM_NS = "http://apply.grants.gov/forms/SF424B-V1.1"
_GLOB_NS = "http://apply.grants.gov/system/Global-V1.0"
_XSD = "SF424B-V1.1.xsd"
_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "sf424b_1_1_generated.xml"

# Every question answered, plus the signature and date Grants.gov fills in on submission.
_DATA = {
    "organization_name": "Lakeside State University",
    "signer": {
        "title": "Director, Sponsored Programs",
        "signature": "Renee Alvarez",
        "date_signed": "2026-11-02",
    },
}

# Only the answers the form requires.
_REQUIRED_ONLY = {
    "organization_name": "Prairie Grain Cooperative, Inc.",
    "signer": {"title": "Chief Financial Officer"},
}


def _generate(data: dict) -> str:
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=data,
            transform_config=sf424b_generated.FORM_XML_TRANSFORM_RULES,
        )
    )
    assert response.success, response.error_message
    return response.xml_data


def _text(xml: str, path: str) -> str | None:
    root = lxml_etree.fromstring(xml.encode())
    element = root.find("/".join(f"{{{_FORM_NS}}}{part}" for part in path.split("/")))
    return None if element is None else element.text


class TestSF424BGeneratedXMLGeneration:
    def test_writes_signer_title_inside_authorized_representative(self):
        xml = _generate(_DATA)
        assert (
            _text(xml, "AuthorizedRepresentative/RepresentativeTitle")
            == "Director, Sponsored Programs"
        )

    def test_writes_signature_as_representative_name(self):
        xml = _generate(_DATA)
        assert _text(xml, "AuthorizedRepresentative/RepresentativeName") == "Renee Alvarez"

    def test_writes_fixed_program_type(self):
        root = lxml_etree.fromstring(_generate(_DATA).encode())
        assert root.get(f"{{{_FORM_NS}}}programType") == "Non-Construction"

    def test_writes_fixed_form_version_identifier(self):
        root = lxml_etree.fromstring(_generate(_DATA).encode())
        assert root.findtext(f"{{{_GLOB_NS}}}FormVersionIdentifier") == "1.1"

    def test_leaves_out_unanswered_submitted_date(self):
        assert _text(_generate(_REQUIRED_ONLY), "SubmittedDate") is None


class TestSF424BGeneratedXSDValidation:
    @pytest.fixture
    def xsd_validator(self):
        xsd_dir = Path(__file__).parents[4] / "src/services/xml_generation/xsds"
        if not (xsd_dir / _XSD).exists():
            pytest.skip(f"{_XSD} not found. Run 'flask task fetch-xsds'.")
        return XSDValidator(xsd_dir)

    def test_full_form_is_valid(self, xsd_validator):
        result = xsd_validator.validate_xml(_generate(_DATA), xsd_validator.xsd_dir / _XSD)
        assert result["valid"], result["error_message"]

    def test_form_without_optional_answers_is_valid(self, xsd_validator):
        result = xsd_validator.validate_xml(_generate(_REQUIRED_ONLY), xsd_validator.xsd_dir / _XSD)
        assert result["valid"], result["error_message"]


class TestSF424BGeneratedSnapshot:
    """Regression snapshot pinning the full generated XML.

    To regenerate after an intentional change, write `_generate(_DATA)` to the snapshot file.
    """

    def test_full_xml_matches_snapshot(self):
        assert _generate(_DATA) == _SNAPSHOT_PATH.read_text()
