from ..harness.form_diff import FormDiff

_DECIMAL = "The form stores exact decimal text and writes it as an XSD decimal."
_MONTH_LIMITS = {
    "InstitutionalBaseSalary": 24,
    "FederalStipendRequested": 12,
    "SupplementationFromOtherSources": 12,
}

DIFF = FormDiff(
    module="phs_fellowship_supplemental_form_generated",
    unmapped_fields={
        "application_type": (
            "SF-424 (R&R) submits this answer. Fellowship uses it only to decide whether "
            "to include the introduction and publication list."
        ),
    },
    differing_rules={
        **{
            f"Budget.{item}Requested{period}/type": _DECIMAL
            for item in ("Tuition", "Childcare")
            for period in ("Year1", "Year2", "Year3", "Year4", "Year5", "Year6", "Total")
        },
        **{
            f"Budget.{item}.{field}/type": _DECIMAL
            for item in _MONTH_LIMITS
            for field in ("Amount", "NumberOfMonths")
        },
        **{
            f"Budget.{item}.NumberOfMonths/{bound}": (
                f"The pattern allows 0 through {limit} months with up to two decimal places. "
                "The XML tests check both bounds."
            )
            for item, limit in _MONTH_LIMITS.items()
            for bound in ("minimum", "maximum")
        },
    },
)
