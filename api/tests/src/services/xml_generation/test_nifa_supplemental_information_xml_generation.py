"""Tests for NIFA Supplemental Information XML generation.

The form is generated from forms/specs and writes its XML from a mapping shaped like the XML
(xml_mapping.json). There's no hand-written form to compare it with, so the XML is checked
against the XSD and pinned in a snapshot.

XSD Reference: https://apply07.grants.gov/apply/forms/schemas/NIFA_Supplemental_Info_1_3-V1.3.xsd
"""

from pathlib import Path

import pytest
from lxml import etree as lxml_etree

from src.form_schema.forms import nifa_supplemental_information_generated
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.utils.attachment_mapping import AttachmentInfo
from src.services.xml_generation.validation.xsd_validator import XSDValidator

_FORM_NS = "http://apply.grants.gov/forms/NIFA_Supplemental_Info_1_3-V1.3"
_XSD = "NIFA_Supplemental_Info_1_3-V1.3.xsd"
_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "nifa_supplemental_info_1_3.xml"

_ATTACHMENT_ID = "5b9f5a3e-2d61-4f55-9d0b-0d2b1f8c4e11"
_ATTACHMENT_MAPPING = {
    _ATTACHMENT_ID: AttachmentInfo(
        filename="conflicts.pdf",
        mime_type="application/pdf",
        file_location="conflicts.pdf",
        hash_value="2jmj7l5rSw0yVb/vlWAYkK/YBwk=",
    )
}

# A land-grant university with an ASAP ID and a conflict of interest list.
_DATA = {
    "opportunity": {
        "title": "Agriculture and Food Research Initiative - Foundational and Applied Science",
        "number": "USDA-NIFA-AFRI-010000",
        "program_name": "Plant Health and Production",
        "program_code": "A1101",
    },
    "applicant": {
        "type": "H: Public/State Controlled Institution of Higher Education",
        "additional_type": "1862 Land-Grant University",
        "supplemental_types": {
            "agricultural_experiment_station": True,
            "cooperative_extension_service": True,
        },
        "has_asap_id": True,
        "asap_recipient_id": "1234567",
    },
    "keywords": "soil health, cover crops, nitrogen",
    "research_of_concern": True,
    "conflict_of_interest_list": _ATTACHMENT_ID,
}

# A nonprofit without an ASAP ID, with only the required answers.
_NONPROFIT = {
    "opportunity": {
        "title": "Community Food Projects Competitive Grants Program",
        "number": "USDA-NIFA-CFP-011000",
        "program_name": "Community Food Projects",
        "program_code": "C1234",
    },
    "applicant": {
        "type": "M: Nonprofit with 501C3 IRS Status (Other than Institution of Higher Education)",
        "has_asap_id": False,
    },
    "keywords": "food security, urban agriculture",
    "research_of_concern": False,
}


def _generate(data: dict) -> str:
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=data,
            transform_config=nifa_supplemental_information_generated.FORM_XML_TRANSFORM_RULES,
            attachment_mapping=_ATTACHMENT_MAPPING,
        )
    )
    assert response.success, response.error_message
    return response.xml_data


def _text(xml: str, path: str) -> str | None:
    root = lxml_etree.fromstring(xml.encode())
    element = root.find("/".join(f"{{{_FORM_NS}}}{part}" for part in path.split("/")))
    return None if element is None else element.text


class TestNIFASupplementalInfoXMLGeneration:
    @pytest.mark.parametrize(
        ("element", "value"),
        [
            ("ApplicantTypeCode", "H: Public/State Controlled Institution of Higher Education"),
            ("AdditionalApplicantTypes", "1862 Land-Grant University"),
            ("SupplementalApplicantType/StateAgriculturalExperimentStation", "Y: Yes"),
            ("ASAP_Recipient_Info/ASAPID", "Y: Yes"),
            ("ASAP_Recipient_Info/RecipientID", "1234567"),
            ("ResearchofConcern", "Y: Yes"),
        ],
    )
    def test_writes_answer(self, element, value):
        assert _text(_generate(_DATA), element) == value

    def test_writes_no_for_applicant_without_asap_id(self):
        xml = _generate(_NONPROFIT)
        assert _text(xml, "ASAP_Recipient_Info/ASAPID") == "N: No"
        assert _text(xml, "ASAP_Recipient_Info/RecipientID") is None
        assert _text(xml, "ResearchofConcern") == "N: No"


class TestNIFASupplementalInfoXSDValidation:
    @pytest.fixture
    def xsd_validator(self):
        xsd_dir = Path(__file__).parents[4] / "src/services/xml_generation/xsds"
        if not (xsd_dir / _XSD).exists():
            pytest.skip(f"{_XSD} not found. Run 'flask task fetch-xsds'.")
        return XSDValidator(xsd_dir)

    @pytest.mark.parametrize("data", [_DATA, _NONPROFIT], ids=["land_grant", "nonprofit"])
    def test_answered_form_is_valid(self, data, xsd_validator):
        result = xsd_validator.validate_xml(_generate(data), xsd_validator.xsd_dir / _XSD)
        assert result["valid"], result["error_message"]


class TestNIFASupplementalInfoSnapshot:
    """Regression snapshot pinning the full generated XML.

    To regenerate after an intentional change, write `_generate(_DATA)` to the snapshot file.
    """

    def test_full_xml_matches_snapshot(self):
        assert _generate(_DATA) == _SNAPSHOT_PATH.read_text()
