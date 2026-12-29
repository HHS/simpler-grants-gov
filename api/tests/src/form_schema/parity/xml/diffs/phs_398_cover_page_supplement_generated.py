from ..harness.form_diff import FormDiff

DIFF = FormDiff(
    module="phs_398_cover_page_supplement_generated",
    unmapped_fields={
        "application_type": (
            "SF-424 (R&R) reports the application type. This supplement uses it only to decide "
            "whether to write inventions and changes. The parity reader skips conditions."
        ),
        "vertebrate_animals_used": (
            "R&R Other Project Information reports animal use. This supplement uses it only to "
            "decide whether to write VertebrateAnimals. The parity reader skips conditions."
        ),
    },
    differing_rules={
        "IncomeBudgetPeriod.BudgetPeriod/type": (
            "The parity reader reports xs:decimal for an xs:int restriction. The form and XSD "
            "both require whole numbers from 1 through 10."
        ),
        "IncomeBudgetPeriod.AnticipatedAmount/type": (
            "The form stores the amount as text so the XML includes the exact decimal amount."
        ),
    },
)
