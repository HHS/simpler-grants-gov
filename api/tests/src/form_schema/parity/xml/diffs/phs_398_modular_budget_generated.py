from ..harness.form_diff import FormDiff

DIFF = FormDiff(
    module="phs_398_modular_budget_generated",
    differing_rules={
        **{
            path: (
                "The dropdown limits applicants to $25,000 increments from $0 to $250,000. The reader checks patterns rather than choices."
            )
            for path in (
                "Periods.DirectCost.DirectCostLessConsortiumFandA/maximum",
                "Periods.DirectCost.DirectCostLessConsortiumFandA/minimum",
            )
        },
        **{
            path: (
                "The form stores money and rates as text to preserve decimal precision. The XML uses xs:decimal."
            )
            for path in (
                "Periods.DirectCost.DirectCostLessConsortiumFandA/type",
                "Periods.DirectCost.ConsortiumFandA/type",
                "Periods.DirectCost.TotalFundsRequestedDirectCosts/type",
                "Periods.IndirectCost.IndirectCostItems.IndirectCostRate/type",
                "Periods.IndirectCost.IndirectCostItems.IndirectCostBase/type",
                "Periods.IndirectCost.IndirectCostItems.IndirectCostFundsRequested/type",
                "Periods.IndirectCost.TotalFundsRequestedIndirectCost/type",
                "Periods.TotalFundsRequestedDirectIndirectCosts/type",
                "CummulativeBudgetInfo.EntirePeriodTotalCost.CumulativeDirectCostLessConsortiumFandA/type",
                "CummulativeBudgetInfo.EntirePeriodTotalCost.CumulativeConsortiumFandA/type",
                "CummulativeBudgetInfo.EntirePeriodTotalCost.CumulativeTotalFundsRequestedDirectCosts/type",
                "CummulativeBudgetInfo.EntirePeriodTotalCost.CumulativeTotalFundsRequestedIndirectCost/type",
                "CummulativeBudgetInfo.EntirePeriodTotalCost.CumulativeTotalFundsRequestedDirectIndirectCosts/type",
            )
        },
        **{
            path: (
                "The rate pattern accepts 0 through 999.99 with up to two decimal places. The reader cannot infer the bounds."
            )
            for path in (
                "Periods.IndirectCost.IndirectCostItems.IndirectCostRate/maximum",
                "Periods.IndirectCost.IndirectCostItems.IndirectCostRate/minimum",
            )
        },
    },
)
