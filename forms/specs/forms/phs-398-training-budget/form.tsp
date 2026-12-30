import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#forms/sf424-r-r/form.tsp";
import "#questions/organization/index.tsp";
import "#questions/types/attachment.tsp";
import "#questions/types/budget.tsp";
import "./fragments.tsp";
import "./examples.tsp";

using SimplerForms;
using Questions.Types;
namespace Forms.Phs398TrainingBudget;

@Meta.form(#{
  id: "phs-398-training-budget",
  formName: "PHS 398 Training Budget",
})
@GrantsGov.form(#{
  legacyFormId: 740,
  shortFormName: "PHS398_TrainingBudget_2_0",
  formVersion: "2.0",
  agencyCode: "SGG",
  ombNumber: "0925-0001",
  expirationDate: "2027-12-31",
})
@example(
  Examples.twoPeriods,
  #{
    title: "Two budget periods",
    description: "The first period includes two single-degree and three dual-degree predoctoral trainees. Both periods include undergraduate stipends and tuition.",
  }
)
@Sgg.priority(Forms.SF424Research.ResearchCover)
model Phs398TrainingBudget {
  @Validation.required(Organization.uei, When<IsProject>)
  @Validation.required(Organization.subawardUei, When<IsSubaward>)
  organization: Organization;

  /** Check "Project" if the budget requested is for the primary applicant organization.
   *
   * Check "Subaward/Consortium" if the budget requested is for subawardee/consortium organization(s). */
  @UI.label("Budget Type")
  @UI.widget(Rendering.Widget.Radio)
  budgetType: BudgetType;

  @minItems(1)
  @maxItems(5)
  @UI.label("Budget Period")
  periods: Period[];

  /** Attach PDF formatted file. See funding opportunity announcement and agency-specific instructions for additional guidance. */
  @UI.label("F. Budget Justification")
  justification: Questions.Types.Attachment;

  @UI.label("Cumulative Budget")
  @Populate.value(
    Totals.direct,
    Sum<Each<Form.periods, Path<[Period.totals, BudgetTotals.direct]>>>
  )
  @Populate.value(
    Totals.indirect,
    Sum<Each<Form.periods, Path<[Period.totals, BudgetTotals.indirect]>>>
  )
  @Populate.value(
    Totals.total,
    Sum<Each<Form.periods, Path<[Period.totals, BudgetTotals.total]>>>
  )
  totals?: Totals;
}

enum BudgetType {
  Project: "Project",
  Subaward: "Subaward/Consortium",
}

model Organization {
  /** This field uses the Unique Entity Identifier (UEI) for the applicant on this application. */
  @UI.label("UEI")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Sgg.prePopulate(Sgg.PrePopulationRule.uei)
  uei?: Questions.Organizations.OrgUei;

  /** Enter the subaward organization’s 12-character Unique Entity Identifier (UEI) from SAM.gov. This field is required for Subaward/Consortium. */
  @UI.label("Subaward UEI")
  subawardUei?: Questions.Organizations.OrgUei;

  @doc(CommonModel.PrefillHelp.Locked.Applicant.name)
  @UI.label("Organization Name from Cover")
  @UI.readOnly
  @Populate.value(If<Answered<CoverSheetOrgName>, CoverSheetOrgName>)
  coverName?: Questions.Organizations.OrgName;

  name?: Questions.Organizations.OrgName;

  /** Enter the legal name of the applicant that will undertake the assistance activity. */
  @UI.label("Subaward Organization Name")
  subawardName?: Questions.Organizations.OrgName;
}

alias CoverSheetOrgName = Path<[
  Population.Sources.common,
  CommonModel.Proposal.applicant,
  CommonModel.Applicant.organization,
  CommonModel.ApplicantOrganization.name
]>;
alias IsProject = Is<Form.budgetType, "eq", BudgetType.Project>;
alias IsSubaward = Is<Form.budgetType, "eq", BudgetType.Subaward>;
alias CopiedName = Path<[Form.organization, Organization.coverName]>;
alias HasCopiedName = Answered<CopiedName>;
