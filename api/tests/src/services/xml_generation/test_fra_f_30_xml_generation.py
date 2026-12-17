"""Tests for FRA F 30 XML generation.

The form is generated from forms/specs and writes its XML from a mapping shaped like the XML
(xml_mapping.json). There's no hand-written form to compare it with, so the XML is checked
against the XSD and pinned in a snapshot.

XSD Reference: https://apply07.grants.gov/apply/forms/schemas/FRA-V1.0.xsd
"""

from pathlib import Path

import pytest
from lxml import etree as lxml_etree

from src.form_schema.forms import fra_f_30_generated
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.validation.xsd_validator import XSDValidator

_FORM_NS = "http://apply.grants.gov/forms/FRA-V1.0"
_XSD = "FRA-V1.0.xsd"
_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "fra_1_0.xml"

_PLACES = [
    "1200 New Jersey Avenue SE, Washington, DC 20590",
    "55 Rail Yard Road, Altoona, Blair County, PA 16601",
    "9 Depot Street, Ogden, Weber County, UT 84401",
]

# Every question answered, plus the signature and date Grants.gov fills in on submission.
_DATA = {
    "places_of_performance": _PLACES,
    "workplaces_not_identified": True,
    "exceeds_lobbying_threshold": False,
    "signer": {
        "name_and_title": "Jordan Park, Chief Financial Officer",
        "signature": "Jordan Park",
        "date_signed": "2026-11-02",
    },
}

# Only the signer, plus the values Grants.gov fills in on submission.
_REQUIRED_ONLY = {
    "signer": {
        "name_and_title": "Jordan Park, Chief Financial Officer",
        "signature": "Jordan Park",
        "date_signed": "2026-11-02",
    },
}


def _generate(data: dict) -> str:
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=data,
            transform_config=fra_f_30_generated.FORM_XML_TRANSFORM_RULES,
        )
    )
    assert response.success, response.error_message
    return response.xml_data


def _text(xml: str, path: str) -> str | None:
    found = lxml_etree.fromstring(xml.encode()).find(
        "/".join(f"{{{_FORM_NS}}}{part}" for part in path.split("/"))
    )
    return None if found is None else found.text


class TestFRAF30XMLGeneration:
    @pytest.mark.parametrize("number", [1, 2, 3])
    def test_writes_each_place_to_its_numbered_element(self, number):
        assert _text(_generate(_DATA), f"PlaceofPerformance{number}") == _PLACES[number - 1]

    def test_writes_one_place_to_first_element_only(self):
        data = {**_REQUIRED_ONLY, "places_of_performance": _PLACES[:1]}
        xml = _generate(data)
        assert [_text(xml, f"PlaceofPerformance{n}") for n in (1, 2, 3)] == [_PLACES[0], None, None]

    @pytest.mark.parametrize(
        ("element", "expected"),
        [("WorkplacesNotIdentified", "Y: Yes"), ("CheckExceeding", "N: No")],
    )
    def test_writes_checkbox_as_yes_or_no(self, element, expected):
        assert _text(_generate(_DATA), element) == expected

    def test_writes_name_and_title_under_authorized_representative(self):
        assert (
            _text(_generate(_DATA), "AuthorizedRepresentative/NameandTitle")
            == "Jordan Park, Chief Financial Officer"
        )


class TestFRAF30XSDValidation:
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


class TestFRAF30Snapshot:
    """Regression snapshot pinning the full generated XML.

    To regenerate after an intentional change, write `_generate(_DATA)` to the snapshot file.
    """

    def test_full_xml_matches_snapshot(self):
        assert _generate(_DATA) == _SNAPSHOT_PATH.read_text()
