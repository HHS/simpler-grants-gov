import "simpler-forms-sgg";
import "#forms/sf424-r-r/form.tsp";
import "#forms/research-and-related-other-project-information/form.tsp";
import "#forms/index.tsp";
import "#questions/research/index.tsp";
import "#questions/types/budget.tsp";
import "#questions/types/yes-no.tsp";
import "#questions/types/contact-info.tsp";
import "@typespec/json-schema";
import "./choices.tsp";
import "./examples.tsp";
import "./fragments.tsp";
using SimplerForms;
namespace Forms.PhsFellowship;

@Sgg.sync(#{
  instructions: "5a11ac14-eb1a-4998-b9a6-c188a8c717c7",
  xml: "mapping",
})
@Meta.form(#{
  id: "phs-fellowship-supplemental-form",
  formName: "PHS Fellowship Supplemental Form",
})
@GrantsGov.form(#{
  legacyFormId: 836,
  shortFormName: "PHS_Fellowship_Supplemental_8_0",
  formVersion: "8.0",
  agencyCode: "SGG",
  ombNumber: "0925-0001",
  expirationDate: "2027-12-31",
})
@example(
  Examples.minimum,
  #{
    title: "Minimum required answers",
    description: "Includes the animal-use answer supplied by R&R Other Project Information. File identifiers are synthetic.",
  }
)
@example(
  Examples.withAppendix,
  #{ title: "Minimum answers with an Appendix file" }
)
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
model Fellowship {
  // The cover sheet determines which questions apply.
  @UI.label("Application type from SF-424 (R&R)")
  @UI.readOnly
  @Populate.value(
    Path<[Population.Sources.common, CommonModel.Proposal.applicationType]>
  )
  applicationType?: Forms.SF424Research.ResearchApplicationType;

  @UI.label("1. Introduction to Application (for Resubmission applications)")
  @UI.enabled(When<IntroductionApplies>)
  @Validation.required(When<IntroductionApplies>)
  introductionToApplication?: Questions.Research.IntroductionToApplication;

  /** Attach PDF formatted file. A page limit is typically enforced for this attachment. See funding opportunity announcement and agency-specific instructions for additional guidance. */
  @UI.label("2. Goals, Preparedness, and Potential")
  goals: Questions.Types.Attachment;

  /** Attach PDF formatted file. A page limit is typically enforced for this attachment. See funding opportunity announcement and agency-specific instructions for additional guidance. */
  @UI.label("3. Training Activities and Timeline")
  trainingActivities: Questions.Types.Attachment;

  /** Attach PDF formatted file. A page limit is typically enforced for this attachment. See funding opportunity announcement and agency-specific instructions for additional guidance. */
  @UI.label("4. Research Training Project Specific Aims")
  researchProjectAims: Questions.Types.Attachment;

  /** Attach PDF formatted file. See funding opportunity announcement and agency-specific instructions for additional guidance. */
  @UI.label("5. Research Training Project Strategy")
  researchProjectStrategy: Questions.Types.Attachment;

  @UI.label("6. Progress Report Publication List (for Renewal applications)")
  @UI.enabled(When<ReportApplies>)
  @Validation.required(When<Is<Fellowship.applicationType, "eq", "Renewal">>)
  progressReportPublicationList?: Questions.Research.ProgressReportPublicationList;

  /** Attach PDF formatted file. See funding opportunity announcement and agency-specific instructions for additional guidance. */
  @UI.label("7. Training in the Responsible Conduct of Research")
  responsibleConductOfResearch: Questions.Types.Attachment;

  /** Attach PDF formatted file. See funding opportunity announcement and agency-specific instructions for additional guidance. */
  @UI.label("8. Sponsor(s) Commitment")
  sponsorsCommitment?: Questions.Types.Attachment;

  @UI.label("9. Letters of Support from Collaborators, Contributors, and Consultants")
  lettersOfSupport?: Questions.Research.LettersOfSupport;

  /** Attach PDF formatted file. See funding opportunity announcement and agency-specific instructions for additional guidance. */
  @UI.label("10. Description of Candidate's Contribution to Program Goals")
  candidatesContribution?: Questions.Types.Attachment;

  /** Pre-populated from the Research & Related Other Project Information form. Indicates whether activities involving vertebrate animals are planned at some time during the proposed project. */
  @UI.label("Are Vertebrate Animals Used?")
  @UI.widget(Rendering.Widget.Radio)
  @UI.readOnly
  @Populate.value(
    Path<[Population.Sources.common, CommonModel.Proposal.animalsUsed]>
  )
  vertebrateAnimalsUsed: Questions.Types.YesNo;

  @UI.label("11. Are vertebrate animals euthanized?")
  @UI.widget(Rendering.Widget.Radio)
  @UI.enabled(When<AnimalsUsed>)
  @Validation.required(When<AnimalsUsed>)
  areAnimalsEuthanized?: Questions.Types.YesNo;

  @UI.label("Is method consistent with American Veterinary Medical Association (AVMA) guidelines?")
  @UI.widget(Rendering.Widget.Radio)
  @UI.enabled(When<AnimalsEuthanized>)
  @Validation.required(When<AnimalsEuthanized>)
  avmaConsistent?: Questions.Types.YesNo;

  /** If you answered “No” to the question “Is method consistent with AVMA Guidelines?” describe the method of euthanasia and provide a scientific justification for its use. If you answered “Yes”, leave the section blank. */
  @UI.label("If \"No\" to AVMA guidelines, describe method and provide scientific justification")
  @maxLength(1000)
  @minLength(1)
  @UI.enabled(When<MethodRequired>)
  @Validation.required(When<MethodRequired>)
  euthanasiaMethodDescription?: string;

  @UI.label("12. Vertebrate Animals")
  @UI.enabled(When<AnimalsUsed>)
  @Validation.required(When<AnimalsUsed>)
  vertebrateAnimals?: Questions.Research.VertebrateAnimals;

  @UI.label("13. Select Agent Research")
  selectAgentResearch?: Questions.Research.SelectAgentResearch;

  @UI.label("14. Resource Sharing Plan")
  resourceSharingPlans?: Questions.Research.ResourceSharingPlans;

  @UI.label("15. Other Plan(s)")
  otherPlans?: Questions.Research.OtherPlans;

  @UI.label("16. Authentication of Key Biological and/or Chemical Resources")
  keyBiologicalAndOrChemicalResources?: Questions.Research.KeyBiologicalAndOrChemicalResources;

  @UI.label("Does the proposed project involve human embryonic stem cells?")
  @UI.widget(Rendering.Widget.Radio)
  humanStemCells: Questions.Types.YesNo;

  /** Check box if you plan to use approved human embryonic stem cells, but cannot reference specific stem cell lines at time of application. */
  @UI.label("Specific stem cell line cannot be referenced at this time. One from the registry will be used.")
  @UI.widget(Rendering.Widget.Checkbox)
  @UI.enabled(
    When<Or<[
      Is<Fellowship.registryNumberUnavailable, "eq", true>,
      Not<Is<Count<Fellowship.registryNumbers>, "gt", 0>>
    ]>>
  )
  registryNumberUnavailable?: boolean;

  /**
   * Enter each four-digit number from the NIH Human Embryonic Stem Cell
   * Registry, such as 0004.
   * To mark the numbers unavailable, delete all rows, including blank ones.
   */
  @UI.label("Registry numbers")
  @maxItems(20)
  @UI.widget(Rendering.Widget.FieldList)
  @UI.enabled(
    When<Or<[
      RegistryNumbersNeeded,
      Is<Count<Fellowship.registryNumbers>, "gt", 0>
    ]>>
  )
  @Validation.required(When<RegistryNumbersNeeded>)
  @Validation.constraints(#{ minItems: 1 }, When<RegistryNumbersNeeded>)
  registryNumbers?: Questions.Research.StemCellRegistryNumber[];

  /** Enter an alternate phone number at which applicant may be reached. */
  @UI.label("18. Alternate Phone Number")
  alternatePhoneNumber?: Questions.Types.PhoneNumber;

  /** Select the type of degree sought during the proposed award, from the list of options provided. If the degree being sought does not appear on the list, please select the most appropriate "other" degree type from the list. Then enter the specific degree type in the field provided. */
  @UI.label("Degree")
  @UI.widget(Rendering.Widget.Select)
  @Validation.required(When<Exists<Fellowship.degreeDate>>)
  degreeType?: DegreeTypeChoice;

  /** If you have selected "other" as your type of degree sought, enter your specific degree type. */
  @UI.label("If \"other\", indicate degree type")
  @maxLength(10)
  @minLength(1)
  @UI.enabled(When<OtherDegree>)
  @Validation.required(When<OtherDegree>)
  otherDegreeTypeText?: string;

  /** Enter the expected degree completion date, in month/year format (MM/YYYY). */
  @UI.label("Expected Completion Date (MM/YYYY)")
  @minLength(7)
  @maxLength(7)
  @pattern("^(0[1-9]|1[0-2])/[0-9]{4}$")
  @UI.enabled(When<Exists<Fellowship.degreeType>>)
  @Validation.required(When<Exists<Fellowship.degreeType>>)
  degreeDate?: string;

  /** Selection is required. Select the field of training from the list provided that best applies to the proposed award. */
  @UI.label("20. Field of Training for Current Proposal")
  @UI.widget(Rendering.Widget.Select)
  fieldOfTraining: FieldOfTrainingChoice;

  @UI.label("21. Current or Prior Kirschstein-NRSA Support? If yes, identify current and prior Kirschstein-NRSA support below")
  @UI.widget(Rendering.Widget.Radio)
  hasNrsaSupport: Questions.Types.YesNo;

  @UI.label("Current or prior support")
  @UI.widget(Rendering.Widget.FieldList)
  @maxItems(4)
  @UI.enabled(When<Is<Fellowship.hasNrsaSupport, "eq", true>>)
  @Validation.required(When<Is<Fellowship.hasNrsaSupport, "eq", true>>)
  @Validation.constraints(
    #{ minItems: 1 },
    When<Is<Fellowship.hasNrsaSupport, "eq", true>>
  )
  priorSupportRecords?: PriorSupport[];

  /** Select Yes if you have applied or plan to apply for other support that would overlap the period covered by this application. */
  @UI.label("22. Applications for Concurrent Support")
  @UI.widget(Rendering.Widget.Radio)
  concurrentSupport: Questions.Types.YesNo;

  /** If you have applied or plan to apply for other concurrent support, attach a PDF formatted file describing that concurrent support. See agency-specific instructions for additional guidance. */
  @UI.label("If yes, describe in an attached file")
  @UI.enabled(When<Is<Fellowship.concurrentSupport, "eq", true>>)
  @Validation.required(When<Is<Fellowship.concurrentSupport, "eq", true>>)
  concurrentSupportDescription?: Questions.Types.Attachment;

  @UI.label("U.S. Citizen or Non-Citizen National?")
  @UI.widget(Rendering.Widget.Radio)
  isUsCitizenOrNational: Questions.Types.YesNo;

  @UI.label("Non-U.S.Citizen")
  @UI.widget(Rendering.Widget.Radio)
  @UI.enabled(When<Is<Fellowship.isUsCitizenOrNational, "eq", false>>)
  @Validation.required(When<Is<Fellowship.isUsCitizenOrNational, "eq", false>>)
  nonUsCitizenshipStatus?: NonUSCitizenChoice;

  /** Check if you are a non-U.S. citizen with a temporary visa who has applied for permanent resident status and expect to hold a permanent resident visa by the earliest possible start date of the award. */
  @UI.label("If you are a non-U.S. citizen with a temporary visa applying for an award that requires permanent residency status, and expect to be granted a permanent resident visa by the start date of the award, check here")
  @UI.widget(Rendering.Widget.Checkbox)
  permanentResidentByAward?: boolean;

  /** Check if this application reflects a change in grantee institution from that indicated on a previous application. */
  @UI.label("24. Change of Sponsoring Institution")
  @UI.widget(Rendering.Widget.Checkbox)
  changeOfInstitution?: boolean;

  /** Enter the name of the former institution if this application reflects a change in grantee institution. */
  @UI.label("Name of Former Institution")
  @maxLength(60)
  @UI.enabled(When<Is<Fellowship.changeOfInstitution, "eq", true>>)
  formerInstitution?: string;

  tuition: Tuition;
  childcare: Childcare;

  @UI.label("27. Present Institutional Base Salary")
  institutionalBaseSalary?: InstitutionalSalary;

  @UI.label("a. Federal Stipend Requested")
  federalStipendRequested?: FederalStipend;

  @UI.label("b. Supplementation from Other Sources")
  supplementationFromOtherSources?: OtherFunding;

  @UI.label("Appendix")
  @UI.widget(Rendering.Widget.AttachmentArray)
  appendix?: Questions.Research.Appendix;
}

alias IntroductionApplies = Is<
  Fellowship.applicationType,
  "in",
  ["Resubmission", "Revision"]
>;
alias ReportApplies = Is<
  Fellowship.applicationType,
  "in",
  ["Renewal", "Resubmission"]
>;

// Applicants can enter a registry number or check Unavailable. The checkbox starts unanswered.
alias RegistryNumbersNeeded = And<[
  Is<Fellowship.humanStemCells, "eq", true>,
  Not<Is<Fellowship.registryNumberUnavailable, "eq", true>>
]>;

alias AnimalsUsed = Is<Fellowship.vertebrateAnimalsUsed, "eq", true>;
alias AnimalsEuthanized = And<[
  AnimalsUsed,
  Is<Fellowship.areAnimalsEuthanized, "eq", true>
]>;
alias MethodRequired = And<[
  AnimalsEuthanized,
  Is<Fellowship.avmaConsistent, "eq", false>
]>;
alias OtherDegree = Is<
  Fellowship.degreeType,
  "in",
  [
    DegreeTypeChoice.MOTH,
    DegreeTypeChoice.DOTH,
    DegreeTypeChoice.DDOT,
    DegreeTypeChoice.MDOT,
    DegreeTypeChoice.VDOT,
    DegreeTypeChoice.OTH
  ]
>;
