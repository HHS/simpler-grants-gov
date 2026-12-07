"""Tests for ED SF-424 Supplement XML generation.

The form is generated from forms/specs and writes its XML from a mapping shaped like the XML
(xml_mapping.json). There's no hand-written form to compare it with, so the XML is checked
against the XSD and pinned in a snapshot.

XSD Reference: https://apply07.grants.gov/apply/forms/schemas/ED_SF424_Supplement_4_0-V4.0.xsd
"""

import copy
from pathlib import Path

import pytest
from lxml import etree as lxml_etree

from src.form_schema.forms import ed_sf424_supplement_generated
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.utils.attachment_mapping import AttachmentInfo
from src.services.xml_generation.validation.xsd_validator import XSDValidator

_FORM_NS = "http://apply.grants.gov/forms/ED_SF424_Supplement_4_0-V4.0"
_XSD = "ED_SF424_Supplement_4_0-V4.0.xsd"
_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "ed_sf424_supplement_4_0.xml"

_ATTACHMENT_ID = "3f0d6c1e-8b7a-4f2e-9a51-6c2d4e8b1a77"
_ATTACHMENT_MAPPING = {
    _ATTACHMENT_ID: AttachmentInfo(
        filename="human-subjects.pdf",
        mime_type="application/pdf",
        file_location="human-subjects.pdf",
        hash_value="2jmj7l5rSw0yVb/vlWAYkK/YBwk=",
    )
}

_NOT_APPLICABLE = (
    "N/A. This item is not applicable because the program competition’s notice inviting "
    "applications (NIA) does not include a definition of either “New Potential Grantee” or "
    "“Novice Applicant.”"
)

_DIRECTOR = {
    "name": {"prefix": "Dr.", "first_name": "Maria", "last_name": "Chen"},
    "level_of_effort": 25,
    "address": {
        "street1": "400 Maryland Ave SW",
        "city": "Washington",
        "state": "DC: District of Columbia",
        "zip_code": "202020001",
        "country": "USA: UNITED STATES",
    },
    "phone": "202-555-0101",
    "email": "maria.chen@example.edu",
}

# A novice applicant with exempt research and a narrative, subject to BABAA.
_DATA = {
    "contacts": {"project_director": {**_DIRECTOR, "alternate_email": "mchen@example.org"}},
    "identifiers": {"ope_id": "00123400"},
    "novice_applicant": {"answer": "Yes", "preference_points": 5},
    "compliance": {
        "human_subjects": {
            "involved": True,
            "exempt": True,
            "exemptions": {"exemption1": True, "exemption4": True},
            "assurance_number": "FWA00001234",
            "narrative": _ATTACHMENT_ID,
        }
    },
    "babaa": {
        "applicability": (
            "This application IS subject to the BABAA domestic sourcing requirements, because "
            "the proposed grant project described in this application includes the following "
            "infrastructure projects or activities:"
        ),
        "construction": True,
        "page_numbers": "12-14",
    },
}

# Only the required answers, with 2a not applicable.
_MINIMAL = {
    "contacts": {"project_director": _DIRECTOR},
    "novice_applicant": {"answer": _NOT_APPLICABLE},
    "compliance": {"human_subjects": {"involved": False}},
}


def _generate(data: dict) -> str:
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=data,
            transform_config=ed_sf424_supplement_generated.FORM_XML_TRANSFORM_RULES,
            attachment_mapping=_ATTACHMENT_MAPPING,
        )
    )
    assert response.success, response.error_message
    return response.xml_data


def _text(xml: str, element: str) -> str | None:
    found = lxml_etree.fromstring(xml.encode()).find(f"{{{_FORM_NS}}}{element}")
    return None if found is None else found.text


def _with_novice_answer(answer: str) -> dict:
    data = copy.deepcopy(_MINIMAL)
    data["novice_applicant"] = {"answer": answer}
    return data


class TestEDSF424SupplementXMLGeneration:
    @pytest.mark.parametrize(
        ("answer", "not_applicable", "is_novice"),
        [
            ("Yes", None, "Y: Yes"),
            ("No", None, "N: No"),
            (_NOT_APPLICABLE, "Y: Yes", None),
        ],
        ids=["yes", "no", "not_applicable"],
    )
    def test_writes_novice_answer_to_one_element(self, answer, not_applicable, is_novice):
        xml = _generate(_with_novice_answer(answer))
        assert _text(xml, "NotApplicable") == not_applicable
        assert _text(xml, "IsNoviceApplicant") == is_novice

    @pytest.mark.parametrize(
        ("element", "value"),
        [
            ("NIAPreferencePoints", "5"),
            ("IsHumanResearch", "Y: Yes"),
            ("IsHumanResearchExempt", "Y: Yes"),
            ("ExemptionNumber1", "Y: Yes"),
            ("ExemptionNumber4", "Y: Yes"),
            ("ExemptionNumber2", None),
            ("SubjecttoBABAA", "Y: Yes"),
            ("Construction", "Y: Yes"),
            ("Remodeling", None),
        ],
    )
    def test_writes_answer(self, element, value):
        assert _text(_generate(_DATA), element) == value

    @pytest.mark.parametrize("answer", ["No", _NOT_APPLICABLE], ids=["no", "not_applicable"])
    def test_leaves_out_preference_points_unless_novice(self, answer):
        data = copy.deepcopy(_DATA)
        data["novice_applicant"]["answer"] = answer
        assert _text(_generate(data), "NIAPreferencePoints") is None

    def test_leaves_out_exempt_answer_without_human_subjects_research(self):
        data = copy.deepcopy(_DATA)
        data["compliance"]["human_subjects"]["involved"] = False
        assert _text(_generate(data), "IsHumanResearchExempt") is None

    def test_writes_narrative_as_attached_file(self):
        root = lxml_etree.fromstring(_generate(_DATA).encode())
        attachment = root.find(f"{{{_FORM_NS}}}Attachment")
        assert attachment is not None
        assert "human-subjects.pdf" in lxml_etree.tostring(attachment, encoding="unicode")


class TestEDSF424SupplementXSDValidation:
    @pytest.fixture
    def xsd_validator(self):
        xsd_dir = Path(__file__).parents[4] / "src/services/xml_generation/xsds"
        if not (xsd_dir / _XSD).exists():
            pytest.skip(f"{_XSD} not found. Run 'flask task fetch-xsds'.")
        return XSDValidator(xsd_dir)

    @pytest.mark.parametrize(
        "data",
        [_DATA, _MINIMAL, _with_novice_answer("No")],
        ids=["full", "minimal", "not_novice"],
    )
    def test_answered_form_is_valid(self, data, xsd_validator):
        result = xsd_validator.validate_xml(_generate(data), xsd_validator.xsd_dir / _XSD)
        assert result["valid"], result["error_message"]


class TestEDSF424SupplementSnapshot:
    """Regression snapshot pinning the full generated XML.

    To regenerate after an intentional change, write `_generate(_DATA)` to the snapshot file.
    """

    def test_full_xml_matches_snapshot(self):
        assert _generate(_DATA) == _SNAPSHOT_PATH.read_text()
