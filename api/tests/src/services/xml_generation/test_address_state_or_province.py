"""Generated forms write State only for a US address and Province only for any other country.

GlobalLibrary's `AddressDataTypeV3` (and R&R Multi-Project Cover's `OptionalAddressType`) put
State and Province in an `xs:choice`, so an address with both fails XSD validation. Multi-Project
Cover's Country is optional: an address without one writes State, never Province.
"""

import importlib
import pkgutil
from pathlib import Path
from typing import Any

import pytest
from lxml import etree as lxml_etree

import src.form_schema.forms as forms_pkg
from src.form_schema.forms import key_contacts_generated, sf424_r_r_multi_project_cover_generated
from src.services.xml_generation.mapping import is_xml_mapping
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.validation.xsd_validator import XSDValidator

XSD_DIR = Path(__file__).parents[4] / "src/services/xml_generation/xsds"
USA = "USA: UNITED STATES"
COUNTRY_OPTIONAL = {"sf424_r_r_multi_project_cover_generated"}


def _address_elements(node: Any) -> list[tuple[str, Any]]:
    """Every State and Province element in a mapping, with what it writes."""
    found: list[tuple[str, Any]] = []
    if isinstance(node, dict):
        for key, value in node.items():
            if key.split(":")[-1] in ("State", "Province"):
                found.append((key.split(":")[-1], value))
            else:
                found.extend(_address_elements(value))
    elif isinstance(node, list):
        for value in node:
            found.extend(_address_elements(value))
    return found


def _forms_with_addresses() -> list:
    params = []
    for module_info in pkgutil.iter_modules(forms_pkg.__path__):
        if not module_info.ispkg:
            continue
        package = importlib.import_module(f"{forms_pkg.__name__}.{module_info.name}")
        mapping = getattr(package, "FORM_XML_TRANSFORM_RULES", None)
        if isinstance(mapping, dict) and is_xml_mapping(mapping) and _address_elements(mapping):
            params.append(pytest.param(module_info.name, mapping, id=module_info.name))
    return params


def _condition(element: str, country: str, country_optional: bool) -> dict:
    """The condition that writes `element`, for an address whose Country is `country`."""
    if not country_optional:
        operator = "equals" if element == "State" else "not_equals"
        return {"field": country, "operator": operator, "value": USA}
    if element == "State":
        return {"field": country, "operator": "in", "value": [USA, None]}
    return {
        "all": [
            {"field": country, "operator": "not_equals", "value": USA},
            {"field": country, "operator": "exists"},
        ]
    }


@pytest.mark.parametrize(("form", "mapping"), _forms_with_addresses())
def test_state_and_province_depend_on_their_own_address_country(form: str, mapping: dict) -> None:
    for element, value in _address_elements(mapping):
        when = value["$when"]
        source = when["then"]["$field"]
        address = source.rsplit(".", 1)[0] + "." if "." in source else ""
        assert when["condition"] == _condition(
            element, f"{address}country", form in COUNTRY_OPTIONAL
        )


def _contact(**address: str) -> dict:
    return {
        "project_role": "Principal Investigator",
        "name": {"first_name": "Jane", "last_name": "Smith"},
        "address": {"street1": "1 Main Street", "city": "Springfield", **address},
        "phone": "2025550100",
        "email": "jane.smith@example.org",
    }


def test_key_contacts_with_stale_state_and_province_validates_against_xsd() -> None:
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            transform_config=key_contacts_generated.FORM_XML_TRANSFORM_RULES,
            application_data={
                "applicant_organization_name": "Acme Corporation",
                "key_contacts": [
                    _contact(country="CAN: CANADA", state="IL: Illinois", province="Ontario"),
                    _contact(
                        country=USA, state="IL: Illinois", province="Ontario", zip_code="62701"
                    ),
                ],
            },
        )
    )
    assert response.success, response.error_message
    xml = response.xml_data
    assert xml is not None

    canada, usa = xml.split("</Key_Contacts_2_0:RoleOnProject>")[:2]
    assert "<globLib:Province>Ontario</globLib:Province>" in canada
    assert "<globLib:State>" not in canada
    assert "<globLib:State>IL: Illinois</globLib:State>" in usa
    assert "<globLib:Province>" not in usa

    result = XSDValidator(XSD_DIR).validate_xml(xml, XSD_DIR / "Key_Contacts_2_0-V2.0.xsd")
    assert result["valid"], result.get("errors")


@pytest.mark.parametrize(
    ("address", "state"),
    [
        ({"state": "MA: Massachusetts"}, ["MA: Massachusetts"]),
        ({"province": "Ontario"}, []),
        ({"state": "MA: Massachusetts", "province": "Ontario"}, ["MA: Massachusetts"]),
    ],
    ids=["state", "province", "state-and-province"],
)
def test_multi_project_cover_without_country_writes_only_state_and_validates_against_xsd(
    address: dict, state: list[str]
) -> None:
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            transform_config=sf424_r_r_multi_project_cover_generated.FORM_XML_TRANSFORM_RULES,
            application_data={
                "contacts": {
                    "point_of_contact": {
                        "name": {"first_name": "Quinn", "last_name": "Bennett"},
                        "address": {"street1": "15 Orchard Street", "city": "Boston", **address},
                    }
                }
            },
        )
    )
    assert response.success, response.error_message
    xml = response.xml_data
    assert xml is not None

    root = lxml_etree.fromstring(xml.encode())
    written = {
        element: [node.text for node in root.xpath(f"//*[local-name()='{element}']")]
        for element in ("State", "Province")
    }
    assert written == {"State": state, "Province": []}

    xsd = XSD_DIR / "RR_SF424_Multi_Project_Cover_4_0-V4.0.xsd"
    result = XSDValidator(XSD_DIR).validate_xml(xml, xsd)
    assert result["valid"], result.get("errors")
