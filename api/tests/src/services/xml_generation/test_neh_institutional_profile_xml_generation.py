"""Tests for NEH Institutional Profile XML generation.

The form is generated from forms/specs and writes its XML from a mapping shaped like the XML
(xml_mapping.json). There's no hand-written form to compare it with, so the XML is checked
against the XSD and pinned in a snapshot.

XSD Reference: https://apply07.grants.gov/apply/forms/schemas/NEHInstitutionalProfile-V1.0.xsd
"""

from pathlib import Path

import pytest
from lxml import etree as lxml_etree

from src.form_schema.forms import neh_institutional_profile_generated
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.validation.xsd_validator import XSDValidator

_FORM_NS = "http://apply.grants.gov/forms/NEHInstitutionalProfile-V1.0"
_XSD = "NEHInstitutionalProfile-V1.0.xsd"
_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "neh_institutional_profile_1_0.xml"

_FIRST_TO_NEH = "This application is the first submitted by the organization to NEH."
_FIRST_TO_PROGRAM = (
    "This application is the first submitted by the organization to this NEH program."
)
_APPLIED_BEFORE = "The organization has applied to this NEH program before."

_PROFILE = {
    "operating_budget": "$250,000 - $749,999",
    "full_time_staff": "3 - 10",
    "part_time_staff": "2 or Less",
    "volunteers": "Above 20",
    "days_open": "Less than 119",
}

# A museum applying to this NEH program for the first time.
_DATA = {"profile": _PROFILE, "previous_applications": _FIRST_TO_PROGRAM}

# Only the required answers.
_REQUIRED_ONLY = {"profile": _PROFILE}


def _generate(data: dict) -> str:
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=data,
            transform_config=neh_institutional_profile_generated.FORM_XML_TRANSFORM_RULES,
        )
    )
    assert response.success, response.error_message
    return response.xml_data


def _text(xml: str, element: str) -> str | None:
    found = lxml_etree.fromstring(xml.encode()).find(f"{{{_FORM_NS}}}{element}")
    return None if found is None else found.text


class TestNEHInstitutionalProfileXMLGeneration:
    @pytest.mark.parametrize(
        ("element", "field", "answer", "code"),
        [
            ("OperatingBudget", "operating_budget", "Below $250,000", "below $250,000"),
            ("OperatingBudget", "operating_budget", "$250,000 - $749,999", "$250,000 - $749,999"),
            ("OperatingBudget", "operating_budget", "Above $2,000,000", "above $2,000,000"),
            ("FullTimeStaff", "full_time_staff", "2 or Less", "2 or less"),
            ("PartTimeStaff", "part_time_staff", "Above 20", "above 20"),
            ("Volunteers", "volunteers", "11 - 20", "11 - 20"),
            ("DaysOpen", "days_open", "Less than 119", "Less than 119"),
            ("DaysOpen", "days_open", "120 or More", "120 or more"),
        ],
    )
    def test_writes_profile_answer_as_xsd_code(self, element, field, answer, code):
        data = {"profile": {**_PROFILE, field: answer}}
        assert _text(_generate(data), element) == code

    @pytest.mark.parametrize(
        ("answer", "new_to_agency", "new_to_program"),
        [
            (_FIRST_TO_NEH, "Y: Yes", "Y: Yes"),
            (_FIRST_TO_PROGRAM, "N: No", "Y: Yes"),
            (_APPLIED_BEFORE, "N: No", "N: No"),
        ],
        ids=["first_to_neh", "first_to_program", "applied_before"],
    )
    def test_writes_both_previous_application_flags_from_one_answer(
        self, answer, new_to_agency, new_to_program
    ):
        xml = _generate({"profile": _PROFILE, "previous_applications": answer})
        assert _text(xml, "NewToAgency") == new_to_agency
        assert _text(xml, "NewToProgram") == new_to_program

    def test_leaves_out_previous_application_flags_when_unanswered(self):
        xml = _generate(_REQUIRED_ONLY)
        assert _text(xml, "NewToAgency") is None
        assert _text(xml, "NewToProgram") is None


class TestNEHInstitutionalProfileXSDValidation:
    @pytest.fixture
    def xsd_validator(self):
        xsd_dir = Path(__file__).parents[4] / "src/services/xml_generation/xsds"
        if not (xsd_dir / _XSD).exists():
            pytest.skip(f"{_XSD} not found. Run 'flask task fetch-xsds'.")
        return XSDValidator(xsd_dir)

    @pytest.mark.parametrize("data", [_DATA, _REQUIRED_ONLY], ids=["full", "required_only"])
    def test_answered_form_is_valid(self, data, xsd_validator):
        result = xsd_validator.validate_xml(_generate(data), xsd_validator.xsd_dir / _XSD)
        assert result["valid"], result["error_message"]


class TestNEHInstitutionalProfileSnapshot:
    """Regression snapshot pinning the full generated XML.

    To regenerate after an intentional change, write `_generate(_DATA)` to the snapshot file.
    """

    def test_full_xml_matches_snapshot(self):
        assert _generate(_DATA) == _SNAPSHOT_PATH.read_text()
