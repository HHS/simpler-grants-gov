"""Tests for NSF Cover Page XML generation.

The form is generated from forms/specs and writes its XML from a mapping shaped like the XML
(xml_mapping.json). There's no hand-written form to compare it with, so the XML is checked
against the XSD and pinned in a snapshot.

XSD Reference: https://apply07.grants.gov/apply/forms/schemas/NSF_CoverPage_2_3-V2.3.xsd
"""

import copy
from pathlib import Path

import pytest
from lxml import etree as lxml_etree

from src.form_schema.forms import nsf_cover_page_generated
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.utils.attachment_mapping import AttachmentInfo
from src.services.xml_generation.validation.xsd_validator import XSDValidator

_FORM_NS = "http://apply.grants.gov/forms/NSF_CoverPage_2_3-V2.3"
_ATT_NS = "http://apply.grants.gov/system/Attachments-V1.0"
_XSD = "NSF_CoverPage_2_3-V2.3.xsd"
_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "nsf_cover_page_2_3.xml"


def _attachment_id(i: int) -> str:
    return f"{i:08d}-aaaa-4bbb-8ccc-dddddddddddd"


_ATTACHMENT_MAPPING = {
    _attachment_id(i): AttachmentInfo(
        filename=f"attachment_{i}.pdf",
        mime_type="application/pdf",
        file_location=f"attachment_{i}.pdf",
        hash_value="2jmj7l5rSw0yVb/vlWAYkK/YBwk=",
    )
    for i in range(1, 6)
}

# An EAGER proposal with tribal impacts, two single-copy documents and every other item.
_DATA = {
    "opportunity": {"number": "PD-24-5678", "closing_date": "2027-03-01"},
    "unit": {
        "division_code": "EAR",
        "division_name": "Earth Sciences",
        "program_code": "157Y00",
        "program_name": "Geophysics",
    },
    "current_or_previous_pi": True,
    "other_information": {
        "beginning_investigator": True,
        "dual_use_research": False,
        "tribal_impacts": True,
    },
    "attachments": {
        "single_copy_documents": [_attachment_id(1), _attachment_id(2)],
        "data_management_plan": _attachment_id(3),
        "concurrence_email": _attachment_id(4),
        "tribal_impacts1": _attachment_id(5),
    },
    "proposal_type": "EAGER",
    "aor_nsf_id": "A1B2C3D4E",
}

# A research proposal with only the required answers.
_RESEARCH = {
    "opportunity": {"number": "PD-24-1234", "closing_date": "2027-02-15"},
    "unit": {"division_code": "CMMI", "program_code": "1504"},
    "attachments": {"data_management_plan": _attachment_id(3)},
    "proposal_type": "Research",
    "aor_nsf_id": "000123456",
}


def _generate(data: dict) -> str:
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=data,
            transform_config=nsf_cover_page_generated.FORM_XML_TRANSFORM_RULES,
            attachment_mapping=_ATTACHMENT_MAPPING,
        )
    )
    assert response.success, response.error_message
    return response.xml_data


def _text(xml: str, path: str) -> str | None:
    root = lxml_etree.fromstring(xml.encode())
    element = root.find("/".join(f"{{{_FORM_NS}}}{part}" for part in path.split("/")))
    return None if element is None else element.text


class TestNSFCoverPageXMLGeneration:
    @pytest.mark.parametrize(
        ("element", "value"),
        [
            ("DueDate", "2027-03-01"),
            ("NSFUnitConsideration/ProgramCode", "157Y00"),
            ("PIInfo/isCurrentPI", "Y: Yes"),
            ("OtherInfo/isPotentialLifeSciences", "N: No"),
            ("OtherInfo/potentialImpacts", "Y: Yes"),
            ("FundingMechanism", "EAGER"),
            ("NSFID", "A1B2C3D4E"),
        ],
    )
    def test_writes_answer(self, element, value):
        assert _text(_generate(_DATA), element) == value

    def test_writes_one_attached_file_per_single_copy_document(self):
        root = lxml_etree.fromstring(_generate(_DATA).encode())
        files = root.findall(f"{{{_FORM_NS}}}Single-CopyDocuments/{{{_ATT_NS}}}AttachedFile")
        assert len(files) == 2

    @pytest.mark.parametrize("element", ["PotentialImpacts1", "PotentialImpacts2"])
    def test_leaves_out_tribal_attachment_when_tribal_impacts_unchecked(self, element):
        data = copy.deepcopy(_DATA)
        data["other_information"]["tribal_impacts"] = False
        data["attachments"]["tribal_impacts2"] = _attachment_id(2)
        root = lxml_etree.fromstring(_generate(data).encode())
        assert root.find(f"{{{_FORM_NS}}}{element}") is None


class TestNSFCoverPageXSDValidation:
    @pytest.fixture
    def xsd_validator(self):
        xsd_dir = Path(__file__).parents[4] / "src/services/xml_generation/xsds"
        if not (xsd_dir / _XSD).exists():
            pytest.skip(f"{_XSD} not found. Run 'flask task fetch-xsds'.")
        return XSDValidator(xsd_dir)

    @pytest.mark.parametrize("data", [_DATA, _RESEARCH], ids=["eager", "research"])
    def test_answered_form_is_valid(self, data, xsd_validator):
        result = xsd_validator.validate_xml(_generate(data), xsd_validator.xsd_dir / _XSD)
        assert result["valid"], result["error_message"]


class TestNSFCoverPageSnapshot:
    """Regression snapshot pinning the full generated XML.

    To regenerate after an intentional change, write `_generate(_DATA)` to the snapshot file.
    """

    def test_full_xml_matches_snapshot(self):
        assert _generate(_DATA) == _SNAPSHOT_PATH.read_text()
