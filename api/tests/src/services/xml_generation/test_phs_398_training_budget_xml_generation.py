from copy import deepcopy
from pathlib import Path

from lxml import etree

from src.form_schema.forms.phs_398_training_budget_generated import FORM, FORM_XML_TRANSFORM_RULES
from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from src.form_schema.rule_processing.json_rule_context import JsonRuleConfig, JsonRuleContext
from src.form_schema.rule_processing.json_rule_processor import process_rule_schema_for_context
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.utils.attachment_mapping import AttachmentInfo
from src.services.xml_generation.validation.xsd_validator import XSDValidator
from tests.lib.data_factories import setup_application_for_form_validation

_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "phs_398_training_budget_2_0.xml"
_FULL = {
    "organization": {"uei": "AB12CD34EF56", "name": "Riverbend Research Cooperative"},
    "budget_type": "Project",
    "periods": [
        {
            "start_date": "2027-01-01",
            "end_date": "2027-12-31",
            "undergraduate": {
                "full_time": 2,
                "short_term": 0,
                "stipends": "12500.25",
                "tuition_and_fees": "240.50",
                "first_year_sophomore": 1,
                "junior_senior": 1,
            },
            "predoc_single_degree": {
                "full_time": 2,
                "short_term": 1,
                "stipends": "200.00",
                "tuition_and_fees": "75.00",
            },
            "predoc_dual_degree": {
                "full_time": 3,
                "short_term": 1,
                "stipends": "200.00",
                "tuition_and_fees": "75.00",
            },
            "other_direct_costs": {
                "trainee_travel": "1850.75",
                "training_related_expenses": "20.00",
                "research_direct_costs": "30.00",
                "consortium_training_costs": "40.00",
            },
            "postdoc_non_degree": {
                "full_time": 3,
                "short_term": 1,
                "stipends": "200.00",
                "tuition_and_fees": "75.00",
                "stipend_level0": 1,
                "stipend_level1": 2,
                "stipend_level2": 3,
                "stipend_level3": 4,
                "stipend_level4": 5,
                "stipend_level5": 6,
                "stipend_level6": 7,
                "stipend_level7": 8,
            },
            "postdoc_degree": {
                "full_time": 3,
                "short_term": 1,
                "stipends": "200.00",
                "tuition_and_fees": "75.00",
                "stipend_level0": 1,
                "stipend_level1": 2,
                "stipend_level2": 3,
                "stipend_level3": 4,
                "stipend_level4": 5,
                "stipend_level5": 6,
                "stipend_level6": 7,
                "stipend_level7": 8,
            },
            "other": {
                "full_time": 3,
                "short_term": 1,
                "stipends": "200.00",
                "tuition_and_fees": "75.00",
            },
            "indirect_cost1": {
                "type": "Campus",
                "rate": "0",
                "base": "3000.00",
                "funds_requested": "0.00",
            },
            "indirect_cost2": {
                "type": "Travel",
                "rate": "999.99",
                "base": "100.00",
                "funds_requested": "999.99",
            },
        },
        {
            "start_date": "2028-01-01",
            "end_date": "2028-12-31",
            "undergraduate": {"full_time": 1, "stipends": "550.75", "tuition_and_fees": "90.50"},
        },
    ],
    "justification": "00000000-0000-4000-8000-000000008005",
}
_UPLOADS = {
    key: AttachmentInfo(filename, "application/pdf", filename, "aeB1+6gdFwih51ijIRn3b8QYn24=")
    for key, filename in {"00000000-0000-4000-8000-000000008005": "justification.pdf"}.items()
}


def _validated_xml(answers, uploads, *, applicant_uei=None):
    # Use the same calculation rules as Save so totals in the snapshot come from the inputs.
    form = setup_application_for_form_validation(
        answers,
        FORM.form_json_schema,
        FORM.form_rule_schema,
        has_organization=applicant_uei is not None,
        uei=applicant_uei,
    )
    context = JsonRuleContext(form, JsonRuleConfig(do_field_validation=False))
    process_rule_schema_for_context(context)
    assert validate_json_schema_for_form(context.json_data, FORM) == []
    response = XMLGenerationService().generate_xml(
        XMLGenerationRequest(
            application_data=context.json_data,
            transform_config=FORM_XML_TRANSFORM_RULES,
            attachment_mapping=uploads,
        )
    )
    assert response.success, response.error_message
    validator = XSDValidator(Path(__file__).parents[4] / "src/services/xml_generation/xsds")
    result = validator.validate_xml(
        response.xml_data, validator.xsd_dir / "PHS398_TrainingBudget_2_0-V2.0.xsd"
    )
    assert result["valid"], result["error_message"]
    return response.xml_data


def test_full_form_matches_snapshot(enable_factory_create):
    xml = _validated_xml(_FULL, _UPLOADS, applicant_uei="AB12CD34EF56")
    assert xml == _SNAPSHOT_PATH.read_text()


def test_required_answers_match_xsd(enable_factory_create):
    answers = {
        "organization": {},
        "budget_type": "Project",
        "periods": [{"start_date": "2027-01-01", "end_date": "2027-12-31"}],
        "justification": _FULL["justification"],
    }
    xml = _validated_xml(answers, _UPLOADS)
    assert etree.fromstring(xml.encode()).findtext("{*}SAMUEI") == "00000000INDV"


def test_switch_to_subaward_and_remove_first_indirect_cost(enable_factory_create):
    answers = deepcopy(_FULL)
    answers["organization"].update(subaward_name="Partner Institute", subaward_uei="XY12ZZ34AB56")
    answers["budget_type"] = "Subaward/Consortium"
    del answers["periods"][0]["indirect_cost1"]
    root = etree.fromstring(_validated_xml(answers, _UPLOADS).encode())
    assert [node.text for node in root.findall("{*}OrganizationName")] == ["Partner Institute"]
    assert [node.text for node in root.findall("{*}SAMUEI")] == ["XY12ZZ34AB56"]
    year = root.find("{*}BudgetYear")
    assert year.find("{*}IndirectCostType1") is None
    assert year.findtext("{*}IndirectCostType2") == "Travel"
    assert year.findtext("{*}IndirectCostFundsRequested2") == "999.99"
    assert year.findtext("{*}PredocTotalNumFullTime") == "5"

    answers["budget_type"] = "Project"
    answers["organization"]["uei"] = "STALE0000000"
    project = etree.fromstring(_validated_xml(answers, _UPLOADS).encode())
    assert [node.text for node in project.findall("{*}SAMUEI")] == ["00000000INDV"]
    assert project.findtext("{*}OrganizationName") == "Riverbend Research Cooperative"
