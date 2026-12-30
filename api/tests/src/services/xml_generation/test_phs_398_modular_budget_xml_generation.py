from pathlib import Path

from lxml import etree

from src.form_schema.forms.phs_398_modular_budget_generated import FORM, FORM_XML_TRANSFORM_RULES
from src.form_schema.jsonschema_validator import validate_json_schema_for_form
from src.form_schema.rule_processing.json_rule_context import JsonRuleConfig, JsonRuleContext
from src.form_schema.rule_processing.json_rule_processor import process_rule_schema_for_context
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.utils.attachment_mapping import AttachmentInfo
from src.services.xml_generation.validation.xsd_validator import XSDValidator
from tests.lib.data_factories import setup_application_for_form_validation

_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "phs_398_modular_budget_1_2.xml"
_FULL = {
    "periods": [
        {
            "start_date": "2027-07-01",
            "end_date": "2028-06-30",
            "direct_costs_less_consortium_fand_a": "250000.00",
            "consortium_fand_a": "5000.00",
            "indirect_costs": [
                {
                    "type": "Modified Total Direct Costs",
                    "rate": "0.00",
                    "base": "150000.00",
                    "funds_requested": "75000.00",
                },
                {
                    "type": "Off-site",
                    "rate": "999.99",
                    "base": "50000.00",
                    "funds_requested": "12500.00",
                },
            ],
            "cognizant_agency": "Example Agency, Sam Lee, 202-555-0141",
            "agreement_date": "2026-05-01",
        },
        {
            "start_date": "2028-07-01",
            "end_date": "2029-06-30",
            "direct_costs_less_consortium_fand_a": "100000.00",
            "indirect_costs": [
                {
                    "type": "Salary & Wages",
                    "rate": "30.00",
                    "base": "60000.00",
                    "funds_requested": "18000.00",
                }
            ],
        },
    ],
    "justifications": {
        "personnel": "00000000-0000-4000-8000-000000004031",
        "consortium": "00000000-0000-4000-8000-000000004032",
        "additional_narrative": "00000000-0000-4000-8000-000000004033",
    },
}
_UPLOADS = {
    key: AttachmentInfo(filename, "application/pdf", filename, "aeB1+6gdFwih51ijIRn3b8QYn24=")
    for key, filename in {
        "00000000-0000-4000-8000-000000004031": "personnel.pdf",
        "00000000-0000-4000-8000-000000004032": "consortium.pdf",
        "00000000-0000-4000-8000-000000004033": "additional_narrative.pdf",
    }.items()
}


def _validated_xml(answers, uploads):
    # Use the same calculation rules as Save so totals in the snapshot come from the inputs.
    form = setup_application_for_form_validation(
        answers, FORM.form_json_schema, FORM.form_rule_schema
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
        response.xml_data, validator.xsd_dir / "PHS398_ModularBudget_1_2-V1.2.xsd"
    )
    assert result["valid"], result["error_message"]
    return response.xml_data


def test_full_form_matches_snapshot(enable_factory_create):
    xml = _validated_xml(_FULL, _UPLOADS)
    assert xml == _SNAPSHOT_PATH.read_text()


def test_required_answers_match_xsd(enable_factory_create):
    xml = _validated_xml({"periods": [{"direct_costs_less_consortium_fand_a": "0.00"}]}, {})
    assert etree.fromstring(xml.encode()).findtext(".//{*}TotalFundsRequestedDirectCosts") == "0.00"


def test_combines_periods_and_indirect_costs(enable_factory_create):
    root = etree.fromstring(_validated_xml(_FULL, _UPLOADS).encode())
    assert [
        element.text for element in root.findall(".//{*}TotalFundsRequestedDirectIndirectCosts")
    ] == ["342500.00", "118000.00"]
    assert root.findtext(".//{*}CumulativeTotalFundsRequestedDirectIndirectCosts") == "460500.00"
