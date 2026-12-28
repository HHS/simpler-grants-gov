from ..harness.form_diff import FormDiff

DIFF = FormDiff(
    module="sbir_sttr_information_generated",
    differing_rules={
        "NumberOfEmployees/type": (
            "Harness gap (#13779). The static checker reports xs:decimal for an xs:integer "
            "restriction. The XML test checks the allowed whole numbers from 1 to 999."
        ),
    },
)
