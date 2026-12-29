from copy import deepcopy
from pathlib import Path

import pytest
from lxml import etree

from src.form_schema.forms.phs_fellowship_supplemental_form_generated import (
    FORM,
    FORM_JSON_SCHEMA,
    FORM_XML_TRANSFORM_RULES,
)
from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.utils.attachment_mapping import AttachmentInfo
from src.services.xml_generation.validation.xsd_validator import XSDValidator

_SNAPSHOT = Path(__file__).parent / "snapshots" / "phs_fellowship_supplemental_form_8_0.xml"
_REQUIRED = next(example for example in FORM_JSON_SCHEMA["examples"] if "appendix" not in example)
_FILES = {
    "goals": _REQUIRED["goals"],
    "training_activities": _REQUIRED["training_activities"],
    "research_project_aims": _REQUIRED["research_project_aims"],
    "research_project_strategy": _REQUIRED["research_project_strategy"],
    "responsible_conduct_of_research": _REQUIRED["responsible_conduct_of_research"],
    "introduction_to_application": "00000000-0000-4000-8000-000000000006",
    "progress_report_publication_list": "00000000-0000-4000-8000-000000000007",
    "sponsors_commitment": "00000000-0000-4000-8000-000000000008",
    "letters_of_support": "00000000-0000-4000-8000-000000000009",
    "candidates_contribution": "00000000-0000-4000-8000-000000000010",
    "vertebrate_animals": "00000000-0000-4000-8000-000000000011",
    "select_agent_research": "00000000-0000-4000-8000-000000000012",
    "resource_sharing_plans": "00000000-0000-4000-8000-000000000013",
    "other_plans": "00000000-0000-4000-8000-000000000014",
    "key_biological_and_or_chemical_resources": "00000000-0000-4000-8000-000000000015",
    "concurrent_support_description": "00000000-0000-4000-8000-000000000016",
}
_APPENDIX = ["00000000-0000-4000-8000-000000000017", "00000000-0000-4000-8000-000000000018"]
_FULL = {
    **_REQUIRED,
    **_FILES,
    "application_type": "Resubmission",
    "vertebrate_animals_used": True,
    "are_animals_euthanized": True,
    "avma_consistent": False,
    "euthanasia_method_description": "See protocol section 2.",
    "human_stem_cells": True,
    "registry_numbers": ["0004", "0012"],
    "alternate_phone_number": "202-555-0123",
    "degree_type": "OTH: Other",
    "other_degree_type_text": "MPhil",
    "degree_date": "05/2028",
    "field_of_training": "102 Bioinformatics",
    "has_nrsa_support": True,
    "prior_support_records": [
        {
            "level": "Predoctoral",
            "support_type": "Individual",
            "grant_number": "F31-1234",
            "start_date": "2024-01-01",
            "end_date": "2024-12-31",
        },
        {"level": "Postdoctoral", "support_type": "Institutional", "grant_number": "T32-5678"},
    ],
    "concurrent_support": True,
    "is_us_citizen_or_national": False,
    "non_us_citizenship_status": "With a Temporary U.S. Visa",
    "permanent_resident_by_award": True,
    "change_of_institution": True,
    "former_institution": "Example University",
    "tuition": {
        "requested": "Funds Requested",
        "year1": "100.20",
        "year2": "200.00",
        "year3": "300.00",
        "year4": "400.00",
        "year5": "500.00",
        "year6": "600.00",
        "total": "2100.20",
    },
    "childcare": {
        "requested": "Funds Requested",
        "year1": "10.25",
        "year2": "20.00",
        "year3": "30.00",
        "year4": "40.00",
        "year5": "50.00",
        "year6": "60.00",
        "total": "210.25",
    },
    "institutional_base_salary": {
        "amount": "56000.00",
        "academic_period": "9-month",
        "number_of_months": "8.50",
    },
    "federal_stipend_requested": {"amount": "4000.00", "number_of_months": "1.15"},
    "supplementation_from_other_sources": {
        "amount": "500.00",
        "number_of_months": "0.29",
        "type": "Salary",
        "source": "University",
    },
    "appendix": _APPENDIX,
}


def _validated_xml(answers: dict) -> str:
    assert validate_json_schema_for_form(answers, FORM) == []
    files = {**_FILES, "appendix1": _APPENDIX[0], "appendix2": _APPENDIX[1]}
    uploads = {
        file_id: AttachmentInfo(
            f"{name}.pdf", "application/pdf", f"{name}.pdf", "aeB1+6gdFwih51ijIRn3b8QYn24="
        )
        for name, file_id in files.items()
    }
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=answers,
            transform_config=FORM_XML_TRANSFORM_RULES,
            attachment_mapping=uploads,
        )
    )
    assert response.success, response.error_message
    validator = XSDValidator(Path(__file__).parents[4] / "src/services/xml_generation/xsds")
    result = validator.validate_xml(
        response.xml_data, validator.xsd_dir / "PHS_Fellowship_Supplemental_8_0-V8.0.xsd"
    )
    assert result["valid"], result["error_message"]
    return response.xml_data


def test_required_answers_match_xsd():
    _validated_xml(_REQUIRED)


def test_full_form_matches_snapshot():
    assert _validated_xml(_FULL) == _SNAPSHOT.read_text()


def test_unavailable_registry_numbers_omit_cell_lines():
    answers = deepcopy(_FULL)
    del answers["registry_numbers"]
    answers["registry_number_unavailable"] = True

    root = etree.fromstring(_validated_xml(answers).encode())
    assert root.findtext(".//{*}StemCells/{*}isHumanStemCellsInvolved") == "Y: Yes"
    assert root.findtext(".//{*}StemCells/{*}StemCellsIndicator") == "Y: Yes"
    assert root.find(".//{*}CellLines") is None


@pytest.mark.parametrize(
    ("application_type", "intro", "report"),
    [
        ("New", False, False),
        ("Revision", True, False),
        ("Renewal", False, True),
        ("Resubmission", True, True),
    ],
)
def test_uploads_follow_cover(application_type, intro, report):
    root = etree.fromstring(
        _validated_xml({**_FULL, "application_type": application_type}).encode()
    )
    names = [node.text for node in root.findall(".//{*}FileName")]
    assert ("introduction_to_application.pdf" in names) is intro
    assert ("progress_report_publication_list.pdf" in names) is report
    assert "goals.pdf" in names


@pytest.mark.parametrize(("salary", "stipend"), [("0", "0"), ("24.00", "12.00")])
def test_month_limits(salary, stipend):
    answers = deepcopy(_FULL)
    answers["institutional_base_salary"]["number_of_months"] = salary
    answers["federal_stipend_requested"]["number_of_months"] = stipend
    answers["supplementation_from_other_sources"]["number_of_months"] = stipend
    root = etree.fromstring(_validated_xml(answers).encode())
    assert [item.text for item in root.findall(".//{*}NumberOfMonths")] == [
        salary,
        stipend,
        stipend,
    ]


def test_inactive_follow_ups_are_omitted():
    answers = {
        **_FULL,
        "vertebrate_animals_used": False,
        "human_stem_cells": False,
        "has_nrsa_support": False,
        "concurrent_support": False,
        "change_of_institution": False,
        "tuition": {**_FULL["tuition"], "requested": "None Requested"},
        "childcare": {"requested": "Funds Requested", "year4": "40.00", "total": "40.00"},
    }
    root = etree.fromstring(_validated_xml(answers).encode())
    for tag in (
        "AreAnimalsEuthanized",
        "AVMAConsistentIndicator",
        "EuthanasiaMethodDescription",
        "VertebrateAnimals",
        "CellLines",
        "CurrentPriorNRSASupport",
        "ConcurrentSupportDescription",
        "FormerInstitution",
        "TuitionRequestedYear1",
        "TuitionRequestedTotal",
        "ChildcareRequestedYear1",
    ):
        assert root.find(f".//{{*}}{tag}") is None, tag
    assert root.findtext(".//{*}ChildcareRequestedYear4") == "40.00"
    assert root.findtext(".//{*}ChildcareRequestedTotal") == "40.00"
