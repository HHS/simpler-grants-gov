"""Tests for Grants.gov Lobbying Form XML generation.

The form is generated from forms/specs and writes its XML from a mapping shaped like the XML
(xml_mapping.json). The hand-written form's XML is tested in test_gg_lobbying_form_xml_generation.py;
this checks the generated form's XML against the XSD and pins it in a snapshot.

XSD Reference: https://apply07.grants.gov/apply/forms/schemas/GG_LobbyingForm-V1.1.xsd
"""

from pathlib import Path

import pytest
from lxml import etree as lxml_etree

from src.form_schema.forms import grants_gov_lobbying_generated
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.validation.xsd_validator import XSDValidator

_FORM_NS = "http://apply.grants.gov/forms/GG_LobbyingForm-V1.1"
_GLOB_LIB_NS = "http://apply.grants.gov/system/GlobalLibrary-V2.0"
_XSD = "GG_LobbyingForm-V1.1.xsd"
_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "gg_lobbying_form_1_1_generated.xml"

# Every question answered, plus the signature and date Grants.gov fills in on submission.
_DATA = {
    "organization_name": "Lakeside State University",
    "signer": {
        "name": {
            "prefix": "Dr.",
            "first_name": "Renee",
            "middle_name": "Ann",
            "last_name": "Alvarez",
            "suffix": "PhD",
        },
        "title": "Director, Sponsored Programs",
        "signature": "Renee Alvarez",
        "date_signed": "2026-11-02",
    },
}

# Only the answers the form requires, plus the values Grants.gov fills in on submission.
_REQUIRED_ONLY = {
    "organization_name": "Prairie Grain Cooperative, Inc.",
    "signer": {
        "name": {"first_name": "Jordan", "last_name": "Park"},
        "title": "Chief Financial Officer",
        "signature": "Jordan Park",
        "date_signed": "2026-11-02",
    },
}


def _generate(data: dict) -> str:
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=data,
            transform_config=grants_gov_lobbying_generated.FORM_XML_TRANSFORM_RULES,
        )
    )
    assert response.success, response.error_message
    return response.xml_data


def _text(xml: str, path: str) -> str | None:
    root = lxml_etree.fromstring(xml.encode())
    parts = [
        (
            f"{{{_GLOB_LIB_NS}}}{part[len('globLib:') :]}"
            if part.startswith("globLib:")
            else f"{{{_FORM_NS}}}{part}"
        )
        for part in path.split("/")
    ]
    element = root.find("/".join(parts))
    return None if element is None else element.text


class TestGrantsGovLobbyingGeneratedXMLGeneration:
    def test_writes_signer_name_as_authorized_representative(self):
        assert _text(_generate(_DATA), "AuthorizedRepresentativeName/globLib:FirstName") == "Renee"

    @pytest.mark.parametrize(
        "element",
        [
            "AuthorizedRepresentativeName/globLib:PrefixName",
            "AuthorizedRepresentativeName/globLib:MiddleName",
        ],
    )
    def test_leaves_out_unanswered_optional_element(self, element):
        assert _text(_generate(_REQUIRED_ONLY), element) is None


class TestGrantsGovLobbyingGeneratedXSDValidation:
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


class TestGrantsGovLobbyingGeneratedSnapshot:
    """Regression snapshot pinning the full generated XML.

    To regenerate after an intentional change, write `_generate(_DATA)` to the snapshot file.
    """

    def test_full_xml_matches_snapshot(self):
        assert _generate(_DATA) == _SNAPSHOT_PATH.read_text()
