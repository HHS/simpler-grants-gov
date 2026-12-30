from src.form_schema.rule_processing.json_rule_field_population import PRE_POPULATION_MAPPER
from src.form_schema.rule_processing.json_rule_prefill import SOURCE_READERS

# Population rules that don't read the opportunity or competition.
NOT_OPPORTUNITY_RULES = {"uei", "sum_monetary", "multiply_by_percentage", "subtract_monetary"}


def test_reads_each_opportunity_population_rule_as_a_prefill_source():
    expected = {
        name: func
        for name, func in PRE_POPULATION_MAPPER.items()
        if name not in NOT_OPPORTUNITY_RULES
    }
    assert SOURCE_READERS["opportunity"] == expected
