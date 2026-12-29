import "simpler-forms";
import "#questions/types/budget.tsp";
import "#ui/widgets.tsp";
import "./choices.tsp";
using SimplerForms;
namespace Forms.PhsFellowship;

model PriorSupport {
  /** Select the level of support from the list provided. */
  @UI.label("Level")
  @UI.widget(Rendering.Widget.Select)
  level: LevelChoice;

  /** Select the Type of support from the list provided. */
  @UI.label("Type")
  @UI.widget(Rendering.Widget.Select)
  supportType: SupportTypeChoice;

  /** If known, enter the start date of this support in the format MM/DD/YYYY. */
  @UI.label("Start Date (if known)")
  startDate?: plainDate;

  /** If known, enter the end date of this support in the format MM/DD/YYYY. */
  @UI.label("End Date (if known)")
  @Validation.notBefore(PriorSupport.startDate)
  endDate?: plainDate;

  /** If known, enter the grant number for this support. */
  @UI.label("Grant Number (if known)")
  @maxLength(19)
  grantNumber?: string;
}

model InstitutionalSalary {
  /** Enter the dollar amount of your present institutional base salary. */
  @UI.label("Amount")
  amount: Questions.Types.BudgetAmount;

  /** Select the appropriate academic period from the list provided. */
  @UI.label("Academic Period")
  @UI.widget(Rendering.Widget.Select)
  academicPeriod: AcademicPeriodChoice;

  /** Enter number of months. Fractions of months (using two decimal places) may be expressed. */
  @UI.label("Number of Months")
  numberOfMonths: SalaryMonths;
}

model FederalStipend {
  /** Enter the requested amount of Federal stipend during the first year of the proposed fellowship. */
  @UI.label("Amount")
  amount: Questions.Types.BudgetAmount;

  /** Enter the number of months for the requested stipend. Fractions of months (using two decimal places) may be expressed. */
  @UI.label("Number of Months")
  numberOfMonths: StipendMonths;
}

model OtherFunding {
  /** Enter the anticipated amount of supplementation from other sources, during the first year of the proposed fellowship. */
  @UI.label("Amount")
  amount: Questions.Types.BudgetAmount;

  /** Enter the number of months for the supplementation. Fractions of months (using two decimal places) may be expressed. */
  @UI.label("Number of Months")
  numberOfMonths: StipendMonths;

  /** Enter the type of supplementation (e.g., sabbatical leave, salary). */
  @UI.label("Type (e.g., sabbatical leave, salary)")
  @minLength(1)
  @maxLength(30)
  type: string;

  /** Enter the source of supplementation. */
  @UI.label("Source")
  @minLength(1)
  @maxLength(50)
  source: string;
}

// Store decimal text because both validators reject valid fractions such as 1.15 with multipleOf: 0.01.
@pattern("^(([0-9]|1[01])([.][0-9]{1,2})?|12([.]0{1,2})?)$")
scalar StipendMonths extends string;

@pattern("^(([0-9]|1[0-9]|2[0-3])([.][0-9]{1,2})?|24([.]0{1,2})?)$")
scalar SalaryMonths extends string;

model Tuition {
  @UI.label("25. Tuition and Fees")
  @UI.widget(Rendering.Widget.Radio)
  requested: FundingRequest;

  /** Enter the Tuition and Fees requested for year 1. */
  @UI.label("Tuition and fees, year 1")
  @UI.enabled(When<Is<Tuition.requested, "eq", FundingRequest.funds>>)
  year1?: Questions.Types.BudgetAmount;

  /** Enter the Tuition and Fees requested for year 2. */
  @UI.label("Tuition and fees, year 2")
  @UI.enabled(When<Is<Tuition.requested, "eq", FundingRequest.funds>>)
  year2?: Questions.Types.BudgetAmount;

  /** Enter the Tuition and Fees requested for year 3. */
  @UI.label("Tuition and fees, year 3")
  @UI.enabled(When<Is<Tuition.requested, "eq", FundingRequest.funds>>)
  year3?: Questions.Types.BudgetAmount;

  /** Enter the Tuition and Fees requested for year 4. */
  @UI.label("Tuition and fees, year 4")
  @UI.enabled(When<Is<Tuition.requested, "eq", FundingRequest.funds>>)
  year4?: Questions.Types.BudgetAmount;

  /** Enter the Tuition and Fees requested for year 5. */
  @UI.label("Tuition and fees, year 5")
  @UI.enabled(When<Is<Tuition.requested, "eq", FundingRequest.funds>>)
  year5?: Questions.Types.BudgetAmount;

  /** When applicable, enter the Tuition and Fees requested for year 6. */
  @UI.label("Tuition and fees, year 6 (when applicable)")
  @UI.enabled(When<Is<Tuition.requested, "eq", FundingRequest.funds>>)
  year6?: Questions.Types.BudgetAmount;

  /** Total of all Tuition and Fees requested (auto-calculated). */
  @UI.label("Tuition and fees, total funds requested")
  @Populate.value(
    Sum<[
      Tuition.year1,
      Tuition.year2,
      Tuition.year3,
      Tuition.year4,
      Tuition.year5,
      Tuition.year6
    ]>
  )
  @UI.readOnly
  total?: Questions.Types.BudgetTotalAmount;
}

model Childcare {
  @UI.label("26. Childcare Costs")
  @UI.widget(Rendering.Widget.Radio)
  requested: FundingRequest;

  /** Enter the Childcare Costs requested for year 1. */
  @UI.label("Childcare costs, year 1")
  @UI.enabled(When<Is<Childcare.requested, "eq", FundingRequest.funds>>)
  year1?: Questions.Types.BudgetAmount;

  /** Enter the Childcare Costs requested for year 2. */
  @UI.label("Childcare costs, year 2")
  @UI.enabled(When<Is<Childcare.requested, "eq", FundingRequest.funds>>)
  year2?: Questions.Types.BudgetAmount;

  /** Enter the Childcare Costs requested for year 3. */
  @UI.label("Childcare costs, year 3")
  @UI.enabled(When<Is<Childcare.requested, "eq", FundingRequest.funds>>)
  year3?: Questions.Types.BudgetAmount;

  /** Enter the Childcare Costs requested for year 4. */
  @UI.label("Childcare costs, year 4")
  @UI.enabled(When<Is<Childcare.requested, "eq", FundingRequest.funds>>)
  year4?: Questions.Types.BudgetAmount;

  /** Enter the Childcare Costs requested for year 5. */
  @UI.label("Childcare costs, year 5")
  @UI.enabled(When<Is<Childcare.requested, "eq", FundingRequest.funds>>)
  year5?: Questions.Types.BudgetAmount;

  /** When applicable, enter the Childcare Costs requested for year 6. */
  @UI.label("Childcare costs, year 6 (when applicable)")
  @UI.enabled(When<Is<Childcare.requested, "eq", FundingRequest.funds>>)
  year6?: Questions.Types.BudgetAmount;

  /** Total of all Childcare Costs requested (auto-calculated). */
  @UI.label("Childcare costs, total funds requested")
  @Populate.value(
    Sum<[
      Childcare.year1,
      Childcare.year2,
      Childcare.year3,
      Childcare.year4,
      Childcare.year5,
      Childcare.year6
    ]>
  )
  @UI.readOnly
  total?: Questions.Types.BudgetTotalAmount;
}
