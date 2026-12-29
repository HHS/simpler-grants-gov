from copy import deepcopy
from pathlib import Path

import pytest
from lxml import etree

from src.form_schema.forms.phs_398_cover_page_supplement_generated import (
    FORM,
    FORM_XML_TRANSFORM_RULES,
)
from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.utils.attachment_mapping import AttachmentInfo
from src.services.xml_generation.validation.xsd_validator import XSDValidator

_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "phs_398_cover_page_supplement_5_0.xml"
_ASSURANCE = "00000000-0000-4000-8000-000000000698"
_CONSENT = "00000000-0000-4000-8000-000000000699"
_UPLOADS = {
    key: AttachmentInfo(filename, "application/pdf", filename, "aeB1+6gdFwih51ijIRn3b8QYn24=")
    for key, filename in {_ASSURANCE: "assurance.pdf", _CONSENT: "consent.pdf"}.items()
}
_FULL = {
    "application_type": "Renewal",
    "vertebrate_animals_used": True,
    "vertebrate_animals": {
        "euthanized": True,
        "avma_consistent": False,
        "method_and_scientific_justification": "See the study protocol and justification.",
    },
    "income_anticipated": True,
    "periods": [
        {"budget_period": 1, "anticipated_amount": "1250.50", "sources": "Workshop fees"},
        {"budget_period": 2, "anticipated_amount": "3200.00", "sources": "Conference fees"},
    ],
    "human_stem_cells": True,
    "registry_number_unavailable": False,
    "registry_numbers": ["0004", "0291"],
    "human_fetal_tissue": {
        "involved": True,
        "compliance_assurance": _ASSURANCE,
        "sample_irb_consent_form": _CONSENT,
    },
    "inventions_and_patents": {"inventions_and_patents": True, "previously_reported": False},
    "changes": {
        "investigator_changed": True,
        "former_investigator": {
            "prefix": "Dr.",
            "first_name": "Morgan",
            "middle_name": "Lee",
            "last_name": "Chen",
            "suffix": "Jr.",
        },
        "recipient_changed": True,
        "former_organization": "Example University",
    },
}


def _validated_xml(answers: dict, uploads=None) -> str:
    assert validate_json_schema_for_form(answers, FORM) == []
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=answers,
            transform_config=FORM_XML_TRANSFORM_RULES,
            attachment_mapping=uploads or {},
        )
    )
    assert response.success, response.error_message
    validator = XSDValidator(Path(__file__).parents[4] / "src/services/xml_generation/xsds")
    result = validator.validate_xml(
        response.xml_data, validator.xsd_dir / "PHS398_CoverPageSupplement_5_0-V5.0.xsd"
    )
    assert result["valid"], result["error_message"]
    return response.xml_data


def test_required_answers_match_xsd():
    _validated_xml(
        {
            "income_anticipated": False,
            "human_stem_cells": False,
            "human_fetal_tissue": {"involved": False},
        }
    )


def test_full_form_matches_snapshot():
    assert _validated_xml(_FULL, _UPLOADS) == _SNAPSHOT_PATH.read_text()


def test_xml_omits_inactive_answers_after_changes():
    answers = deepcopy(_FULL)
    answers.update(
        application_type="New",
        vertebrate_animals_used=False,
        income_anticipated=False,
        human_stem_cells=False,
    )
    answers["human_fetal_tissue"]["involved"] = False
    root = etree.fromstring(_validated_xml(answers, _UPLOADS).encode())
    assert [etree.QName(child).localname for child in root] == [
        "ProgramIncome",
        "StemCells",
        "isHumanFetalTissueInvolved",
    ]
    assert [child.text for child in root.find("{*}StemCells")] == ["N: No"]


@pytest.mark.parametrize("application_type", ["Revision", "Continuation", "Resubmission"])
def test_xml_includes_only_applicable_follow_ups(application_type):
    answers = deepcopy(_FULL)
    answers["application_type"] = application_type
    answers["vertebrate_animals"]["euthanized"] = False
    answers["registry_number_unavailable"] = True
    del answers["registry_numbers"]
    answers["inventions_and_patents"]["inventions_and_patents"] = False
    answers["changes"].update(investigator_changed=False, recipient_changed=False)
    root = etree.fromstring(_validated_xml(answers, _UPLOADS).encode())
    assert root.findtext("{*}VertebrateAnimals/{*}AnimalEuthanasiaIndicator") == "N: No"
    assert root.findtext("{*}StemCells/{*}StemCellsIndicator") == "Y: Yes"
    assert root.findtext("{*}IsInventionsAndPatents") == (
        "N: No" if application_type == "Resubmission" else None
    )
    assert root.findtext("{*}IsChangeOfPDPI") == "N: No"
    assert root.findtext("{*}IsChangeOfInstitution") == "N: No"
    for tag in [
        "AVMAConsistentIndicator",
        "EuthanasiaMethodDescription",
        "CellLines",
        "IsPreviouslyReported",
        "FormerPD_Name",
        "FormerInstitutionName",
    ]:
        assert root.find(".//{*}" + tag) is None


def test_income_bounds_match_xsd():
    answers = {
        "income_anticipated": True,
        "periods": [
            {"budget_period": 1, "anticipated_amount": "0.00", "sources": "Fees"},
            {"budget_period": 10, "anticipated_amount": "999999999999.99", "sources": "Sales"},
        ],
        "human_stem_cells": False,
        "human_fetal_tissue": {"involved": False},
    }
    root = etree.fromstring(_validated_xml(answers).encode())
    periods = root.findall("{*}IncomeBudgetPeriod")
    assert [row.findtext("{*}BudgetPeriod") for row in periods] == ["1", "10"]
    assert [row.findtext("{*}AnticipatedAmount") for row in periods] == [
        "0.00",
        "999999999999.99",
    ]
