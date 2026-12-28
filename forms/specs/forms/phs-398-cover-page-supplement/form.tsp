import "simpler-forms-sgg";
import "#forms/sf424-r-r/form.tsp";
import "#forms/research-and-related-other-project-information/form.tsp";
import "#questions/types/yes-no.tsp";
import "#forms/index.tsp";
import "#questions/research/index.tsp";
import "simpler-forms";
import "@typespec/json-schema";
import "#ui/widgets.tsp";
import "./examples.tsp";
import "./fragments.tsp";
using SimplerForms;
namespace Forms.Phs398CoverPageSupplement;
@Sgg.sync(#{
  instructions: "509244f8-54ec-4274-902b-769ae0fb44e5",
  xml: "mapping",
})
@Meta.form(#{
  id: "phs-398-cover-page-supplement",
  formName: "PHS 398 Cover Page Supplement",
})
@GrantsGov.form(#{
  legacyFormId: 698,
  shortFormName: "PHS398_CoverPageSupplement_5_0",
  formVersion: "5.0",
  agencyCode: "SGG",
  ombNumber: "0925-0001",
  expirationDate: "2027-12-31",
})
@example(
  Examples.noIncomeOrStemCells,
  #{ title: "No program income or stem cells" }
)
@example(
  Examples.incomeAndRegistry,
  #{ title: "Program income and a registry number" }
)
@UI.label("PHS 398 Cover Page Supplement")
// The compiler allows one conditional limit per list. The field sets the minimum,
// so enforce the opposite case here when the applicant checks Unavailable.
@TypeSpec.JsonSchema.extension(
  "if",
  #{
    required: #["human_stem_cells", "registry_number_unavailable"],
    properties: #{
      human_stem_cells: #{ `const`: true },
      registry_number_unavailable: #{ `const`: true },
    },
  }
)
@TypeSpec.JsonSchema.extension(
  "then",
  #{ properties: #{ registry_numbers: #{ maxItems: 0 } } }
)
@Sgg.priority(
  Forms.ResearchAndRelatedOtherProjectInformation.ResearchAndRelatedOtherProjectInformation,
  Forms.SF424Research.ResearchCover
)
model PhsCoverSupplementForm {
  // The cover sheet determines which questions apply.
  @UI.label("Application type from SF-424 (R&R)")
  @UI.readOnly
  @Populate.value(
    Path<[Population.Sources.common, CommonModel.Proposal.applicationType]>
  )
  applicationType?: Forms.SF424Research.ResearchApplicationType;

  /** To change this answer, edit R&R Other Project Information. */
  @UI.label("Vertebrate animal use from R&R Other Project Information")
  @UI.readOnly
  @Populate.value(
    Path<[Population.Sources.common, CommonModel.Proposal.animalsUsed]>
  )
  vertebrateAnimalsUsed?: Questions.Types.YesNo;

  @Validation.required(
    When<Is<PhsCoverSupplementForm.vertebrateAnimalsUsed, "eq", true>>
  )
  @Validation.required(
    PhsCoverVertebrateAnimals.euthanized,
    When<Is<PhsCoverSupplementForm.vertebrateAnimalsUsed, "eq", true>>
  )
  @Validation.required(
    PhsCoverVertebrateAnimals.avmaConsistent,
    When<AnimalsEuthanized>
  )
  @Validation.required(
    PhsCoverVertebrateAnimals.methodAndScientificJustification,
    When<And<[
      AnimalsEuthanized,
      Is<
        Path<[
          PhsCoverSupplementForm.vertebrateAnimals,
          PhsCoverVertebrateAnimals.avmaConsistent
        ]>,
        "eq",
        false
      >
    ]>>
  )
  @UI.label("1. Vertebrate Animals")
  vertebrateAnimals?: PhsCoverVertebrateAnimals;

  @UI.label("Is program income anticipated during the periods for which the grant support is requested?")
  incomeAnticipated: Questions.Types.YesNo;

  @UI.label("Income by budget period")
  @UI.widget(Rendering.Widget.FieldList)
  @UI.enabled(When<Is<PhsCoverSupplementForm.incomeAnticipated, "eq", true>>)
  @Validation.required(
    When<Is<PhsCoverSupplementForm.incomeAnticipated, "eq", true>>
  )
  @Validation.constraints(
    #{ minItems: 1 },
    When<Is<PhsCoverSupplementForm.incomeAnticipated, "eq", true>>
  )
  @maxItems(10)
  periods?: PhsCoverProgramIncomePeriodsItem[];

  /** If you select Yes, enter the registry numbers below or indicate that the numbers are not available yet. */
  @UI.label("Does the proposed project involve human embryonic stem cells?")
  humanStemCells: Questions.Types.YesNo;

  /** Check box if you plan to use approved human embryonic stem cells, but cannot reference specific stem cell lines at time of application. */
  @UI.label("Specific stem cell line cannot be referenced at this time. One from the registry will be used.")
  @UI.widget(Rendering.Widget.Checkbox)
  @UI.enabled(
    When<Or<[
      Is<PhsCoverSupplementForm.registryNumberUnavailable, "eq", true>,
      Not<Is<Count<PhsCoverSupplementForm.registryNumbers>, "gt", 0>>
    ]>>
  )
  registryNumberUnavailable?: boolean;

  /**
   * Enter each four-digit number from the NIH Human Embryonic Stem Cell
   * Registry, such as 0004.
   * To mark the numbers unavailable, delete all rows, including blank ones.
   */
  @UI.label("Registry numbers")
  @UI.widget(Rendering.Widget.FieldList)
  @maxItems(200)
  @UI.enabled(
    When<Or<[
      RegistryNumbersNeeded,
      Is<Count<PhsCoverSupplementForm.registryNumbers>, "gt", 0>
    ]>>
  )
  @Validation.required(When<RegistryNumbersNeeded>)
  @Validation.constraints(#{ minItems: 1 }, When<RegistryNumbersNeeded>)
  registryNumbers?: Questions.Research.StemCellRegistryNumber[];

  @UI.label("4. Human Fetal Tissue")
  humanFetalTissue: PhsCoverHumanFetalTissue;

  @Validation.required(
    When<Is<PhsCoverSupplementForm.applicationType, "eq", "Renewal">>
  )
  @Validation.required(
    PhsCoverInventionsAndPatents.inventionsAndPatents,
    When<Is<PhsCoverSupplementForm.applicationType, "eq", "Renewal">>
  )
  @Validation.required(
    PhsCoverInventionsAndPatents.previouslyReported,
    When<And<[
      InventionsApply,
      Is<
        Path<[
          PhsCoverSupplementForm.inventionsAndPatents,
          PhsCoverInventionsAndPatents.inventionsAndPatents
        ]>,
        "eq",
        true
      >
    ]>>
  )
  @UI.label("5. Inventions and Patents")
  inventionsAndPatents?: PhsCoverInventionsAndPatents;

  @Validation.required(
    PhsCoverChanges.formerInvestigator,
    When<InvestigatorChanged>
  )
  @Validation.required(
    Path<[
      PhsCoverChanges.formerInvestigator,
      PhsCoverChangesFormerInvestigator.firstName
    ]>,
    When<InvestigatorChanged>
  )
  @Validation.required(
    Path<[
      PhsCoverChanges.formerInvestigator,
      PhsCoverChangesFormerInvestigator.lastName
    ]>,
    When<InvestigatorChanged>
  )
  @Validation.required(
    PhsCoverChanges.formerOrganization,
    When<And<[
      ChangesApply,
      Is<
        Path<[
          PhsCoverSupplementForm.changes,
          PhsCoverChanges.recipientChanged
        ]>,
        "eq",
        true
      >
    ]>>
  )
  @UI.label("6. Change of Investigator or Recipient")
  changes?: PhsCoverChanges;
}
@@TypeSpec.JsonSchema.extension(
  PhsCoverVertebrateAnimals,
  "additionalProperties",
  false
);
@@TypeSpec.JsonSchema.extension(
  PhsCoverProgramIncomePeriodsItem,
  "additionalProperties",
  false
);

@@TypeSpec.JsonSchema.extension(
  PhsCoverHumanFetalTissue,
  "additionalProperties",
  false
);
@@TypeSpec.JsonSchema.extension(
  PhsCoverInventionsAndPatents,
  "additionalProperties",
  false
);
@@TypeSpec.JsonSchema.extension(
  PhsCoverChangesFormerInvestigator,
  "additionalProperties",
  false
);
@@TypeSpec.JsonSchema.extension(PhsCoverChanges, "additionalProperties", false);
@@TypeSpec.JsonSchema.extension(
  PhsCoverSupplementForm,
  "additionalProperties",
  false
);

@@Validation.required(
  PhsCoverHumanFetalTissue.complianceAssurance,
  When<Is<PhsCoverHumanFetalTissue.involved, "eq", true>>
);
@@Validation.required(
  PhsCoverHumanFetalTissue.sampleIrbConsentForm,
  When<Is<PhsCoverHumanFetalTissue.involved, "eq", true>>
);
@@UI.enabled(
  PhsCoverHumanFetalTissue.complianceAssurance,
  When<Is<PhsCoverHumanFetalTissue.involved, "eq", true>>
);
@@UI.enabled(
  PhsCoverHumanFetalTissue.sampleIrbConsentForm,
  When<Is<PhsCoverHumanFetalTissue.involved, "eq", true>>
);
@@UI.enabled(
  PhsCoverInventionsAndPatents.previouslyReported,
  When<Is<PhsCoverInventionsAndPatents.inventionsAndPatents, "eq", true>>
);
@@UI.enabled(
  PhsCoverChanges.formerInvestigator,
  When<Is<PhsCoverChanges.investigatorChanged, "eq", true>>
);
@@UI.enabled(
  PhsCoverChanges.formerOrganization,
  When<Is<PhsCoverChanges.recipientChanged, "eq", true>>
);

alias InventionsApply = Is<
  PhsCoverSupplementForm.applicationType,
  "in",
  ["Renewal", "Resubmission"]
>;
alias ChangesApply = Is<
  PhsCoverSupplementForm.applicationType,
  "in",
  ["Revision", "Renewal", "Resubmission", "Continuation"]
>;

alias AnimalsEuthanized = And<[
  Is<PhsCoverSupplementForm.vertebrateAnimalsUsed, "eq", true>,
  Is<
    Path<[
      PhsCoverSupplementForm.vertebrateAnimals,
      PhsCoverVertebrateAnimals.euthanized
    ]>,
    "eq",
    true
  >
]>;

alias InvestigatorChanged = And<[
  ChangesApply,
  Is<
    Path<[
      PhsCoverSupplementForm.changes,
      PhsCoverChanges.investigatorChanged
    ]>,
    "eq",
    true
  >
]>;

// Applicants can enter a registry number or check Unavailable. The checkbox starts unanswered.
alias RegistryNumbersNeeded = And<[
  Is<PhsCoverSupplementForm.humanStemCells, "eq", true>,
  Not<Is<PhsCoverSupplementForm.registryNumberUnavailable, "eq", true>>
]>;
