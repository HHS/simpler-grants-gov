from pathlib import Path

from lxml import etree

from src.form_schema.forms.research_and_related_other_project_information_generated import (
    FORM,
    FORM_JSON_SCHEMA,
    FORM_XML_TRANSFORM_RULES,
)
from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.utils.attachment_mapping import AttachmentInfo
from src.services.xml_generation.validation.xsd_validator import XSDValidator

_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "rr_other_project_information_1_4.xml"


def _validated_xml(answers: dict, uploads=None) -> str:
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
        response.xml_data, validator.xsd_dir / "RR_OtherProjectInfo_1_4-V1.4.xsd"
    )
    assert result["valid"], result["error_message"]
    return response.xml_data


def test_required_answers_match_xsd():
    assert validate_json_schema_for_form(_REQUIRED_ONLY, FORM) == []
    _validated_xml(_REQUIRED_ONLY)


_REQUIRED_ONLY, _, _COMPLETED_REVIEWS = FORM_JSON_SCHEMA["examples"]


def test_full_form_matches_snapshot():
    files = {
        _COMPLETED_REVIEWS["project_summary_abstract"]: "abstract.pdf",
        _COMPLETED_REVIEWS["project_narrative"]: "narrative.pdf",
        _COMPLETED_REVIEWS["bibliography_references_cited"]: "references.pdf",
        _COMPLETED_REVIEWS["facilities_other_resources"]: "facilities.pdf",
        _COMPLETED_REVIEWS["equipment"]: "equipment.pdf",
        _COMPLETED_REVIEWS["other_attachments"][0]: "first.pdf",
        _COMPLETED_REVIEWS["other_attachments"][1]: "second.pdf",
    }
    uploads = {
        key: AttachmentInfo(filename, "application/pdf", filename, "aeB1+6gdFwih51ijIRn3b8QYn24=")
        for key, filename in files.items()
    }
    assert validate_json_schema_for_form(_COMPLETED_REVIEWS, FORM) == []
    assert _validated_xml(_COMPLETED_REVIEWS, uploads) == _SNAPSHOT_PATH.read_text()


def test_exempt_project_preserves_each_code_and_omits_previous_approval_date():
    answers = {
        **_REQUIRED_ONLY,
        "human_subjects": {
            "involved": True,
            "exempt": True,
            "exemption_numbers": list("14823567"),
            "irb_pending": False,
            "irb_approval_date": "2026-01-12",
        },
    }
    assert validate_json_schema_for_form(answers, FORM) == []
    root = etree.fromstring(_validated_xml(answers).encode())
    assert [n.text for n in root.findall(".//{*}ExemptionNumber")] == [
        "E1",
        "E4",
        "E8",
        "E2",
        "E3",
        "E5",
        "E6",
        "E7",
    ]
    assert root.find(".//{*}HumanSubjectIRBReviewDate") is None
    assert root.find(".//{*}HumanSubjectIRBReviewIndicator") is None


def test_switching_to_no_omits_inactive_answers_but_preserves_optional_explanation():
    answers = {
        **_REQUIRED_ONLY,
        **{
            key: {**_COMPLETED_REVIEWS[key], **value}
            for key, value in _REQUIRED_ONLY.items()
            if isinstance(value, dict)
        },
    }
    assert validate_json_schema_for_form(answers, FORM) == []
    root = etree.fromstring(_validated_xml(answers).encode())
    for element in (
        "HumanSubjectsSupplement",
        "VertebrateAnimalsSupplement",
        "EnvironmentalImpactExplanation",
        "EnvironmentalExemption",
        "HistoricDesignationExplanation",
        "ActivitiesPartnershipsCountries",
    ):
        assert root.find(f".//{{*}}{element}") is None
    assert (
        root.findtext(".//{*}InternationalActivitiesExplanation")
        == answers["international_activities"]["explanation"]
    )
