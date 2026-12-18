from pathlib import Path

import pytest
from lxml import etree

from src.form_schema.forms.research_related_personal_data_generated import (
    FORM,
    FORM_JSON_SCHEMA,
    FORM_XML_TRANSFORM_RULES,
)
from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.validation.xsd_validator import XSDValidator

_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "research_related_personal_data_1_2.xml"

_REQUIRED_ONLY = {"project_director": {"name": {"first_name": "Casey", "last_name": "Example"}}}


def _validated_xml(answers: dict) -> str:
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=answers,
            transform_config=FORM_XML_TRANSFORM_RULES,
        )
    )
    assert response.success, response.error_message
    validator = XSDValidator(Path(__file__).parents[4] / "src/services/xml_generation/xsds")
    result = validator.validate_xml(
        response.xml_data, validator.xsd_dir / "RR_PersonalData_1_2-V1.2.xsd"
    )
    assert result["valid"], result["error_message"]
    return response.xml_data


def test_required_answers_match_xsd():
    assert validate_json_schema_for_form(_REQUIRED_ONLY, FORM) == []
    root = etree.fromstring(_validated_xml(_REQUIRED_ONLY).encode())
    assert root.find(".//{*}Ethnicity") is None


def test_full_form_matches_snapshot():
    director = {
        "name": {
            "prefix": "Dr.",
            "first_name": "Casey",
            "middle_name": "A",
            "last_name": "Example",
            "suffix": "Jr.",
        },
        "gender": "Female",
        "race": ["Asian", "White"],
        "ethnicity": "Non-Hispanic or Latino",
        "disability_status": ["Hearing", "Visual"],
        "citizenship": "US Citizen",
    }
    answers = {**FORM_JSON_SCHEMA["examples"][0], "project_director": director}
    assert validate_json_schema_for_form(answers, FORM) == []
    assert _validated_xml(answers) == _SNAPSHOT_PATH.read_text()


@pytest.mark.parametrize(
    ("answer", "code"),
    [
        ("Hispanic or Latino", "Hispanic or Latino"),
        ("Non-Hispanic or Latino", "Not Hispanic or Latino"),
        ("Do Not Wish To Provide", "Do Not Wish To Provide"),
    ],
)
def test_ethnicity_codes_for_each_person(answer, code):
    director = {**_REQUIRED_ONLY["project_director"], "ethnicity": answer}
    answers = {
        "project_director": director,
        "co_project_directors": [
            {"name": {"first_name": "Alex", "last_name": "Example"}, "ethnicity": answer}
        ],
    }
    assert validate_json_schema_for_form(answers, FORM) == []
    root = etree.fromstring(_validated_xml(answers).encode())
    assert [person.findtext("{*}Ethnicity") for person in root] == [code, code]


def test_each_person_keeps_their_own_answers():
    def director(name, races):
        return {"name": {"first_name": name, "last_name": "Example"}, "race": races}

    answers = {
        "project_director": director("Casey", ["Asian", "White"]),
        "co_project_directors": [
            director("Alex", ["White"]),
            director("Robin", ["Do Not Wish to Provide"]),
        ],
    }
    root = etree.fromstring(_validated_xml(answers).encode())
    assert [
        (p.findtext(".//{*}FirstName"), [r.text for r in p.findall("{*}Race")]) for p in root
    ] == [("Casey", ["Asian", "White"]), ("Alex", ["White"]), ("Robin", ["Do Not Wish to Provide"])]
