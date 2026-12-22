import "@typespec/json-schema";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/organization/index.tsp";
import "#questions/types/attachment.tsp";
import "#questions/types/yes-no.tsp";
import "#ui/widgets.tsp";

import "./examples.tsp";

using SimplerForms;

namespace Forms.SbirSttrInformation;

@Sgg.sync(#{
  instructions: "d6a74a43-3016-40c1-ac5b-bf1adc90dc9b",
  xml: "mapping",
})
@Meta.form(#{ id: "sbir-sttr-information", formName: "SBIR/STTR Information" })
@GrantsGov.form(#{
  legacyFormId: 787,
  shortFormName: "SBIR_STTR_Information_3_0",
  formVersion: "3.0",
  agencyCode: "SGG",
  ombNumber: "4040-0001",
  expirationDate: "2029-01-31",
})
@UI.label("SBIR/STTR Information")
@example(Examples.hhsPhaseI)
model SbirSttrInformation {
  application: Application;
  smallBusiness: SmallBusiness;
  program: Program;
  project: Project;
}

enum SbirAgency {
  DOE: "DOE",
  HHS: "HHS",
  USDA: "USDA",
  Other: "Other",
}

enum SbirProgramType {
  SBIR: "SBIR",
  STTR: "STTR",
  Both: "Both",
}

enum SbirApplicationType {
  PhaseI: "Phase I",
  PhaseII: "Phase II",
  FastTrack: "Fast-Track",
  DirectPhaseII: "Direct Phase II",
  PhaseIIA: "Phase IIA",
  PhaseIIB: "Phase IIB",
  PhaseIIC: "Phase IIC",
  CommercializationReadinessProgram: "Commercialization Readiness Program",
}

// requiredWhen checks one field. DOE also requires the plan for Phase I.
@TypeSpec.JsonSchema.extension(
  "allOf",
  #[
    #{
      `if`: #{
        required: #["application_type"],
        properties: #{
          application_type: #{ `enum`: #["Phase II", "Fast-Track"] },
        },
      },
      then: #{ required: #["commercialization_plan"] },
    },
    #{
      `if`: #{
        required: #["agency", "application_type"],
        properties: #{
          agency: #{ `const`: "DOE" },
          application_type: #{ `const`: "Phase I" },
        },
      },
      then: #{ required: #["commercialization_plan"] },
    }
  ]
)
model Application {
  /** This field is required. */
  @UI.label("Agency to which you are applying (select only one)")
  @UI.widget(Rendering.Widget.Radio)
  agency: SbirAgency;

  /** If "Other" is selected, enter agency name. */
  @UI.label("Other Agency")
  @minLength(0)
  @maxLength(20)
  @Validation.required(When<Is<Application.agency, "eq", SbirAgency.Other>>)
  @UI.enabled(When<Is<Application.agency, "eq", SbirAgency.Other>>)
  @Validation.constraints(
    #{ minLength: 1 },
    When<Is<Application.agency, "eq", SbirAgency.Other>>
  )
  otherAgency?: string;

  /** See agency-specific instructions to determine application type participation. This field is required. */
  @UI.label("Application Type (select only one)")
  @UI.widget(Rendering.Widget.Radio)
  applicationType: SbirApplicationType;

  /** Enter Phase I Letter of Intent Number. */
  @UI.label("Phase I Letter of Intent Number")
  @minLength(0)
  @maxLength(20)
  phaseILetterOfIntentNumber?: string;

  /** Enter Agency Topic/Subtopic. */
  @UI.label("Agency Topic/Subtopic")
  @minLength(0)
  @maxLength(10)
  @Validation.required(When<Is<Application.agency, "eq", SbirAgency.DOE>>)
  @Validation.constraints(
    #{ minLength: 1 },
    When<Is<Application.agency, "eq", SbirAgency.DOE>>
  )
  agencyTopicSubtopic?: string;

  /** The following applications require a Commercialization Plan: Phase I (DOE only), Phase II (all agencies), Phase I/II Fast-Track (all agencies). Include a Commercialization Plan in accordance with the agency announcement and/or agency-specific instructions. */
  @UI.label("8. Commercialization Plan")
  @UI.widget(Rendering.Widget.Attachment)
  commercializationPlan?: Questions.Types.Attachment;
}

model SmallBusiness {
  /** Enter the SBC Control ID. This field is required. (This 9 digit code is obtained from the Small Business Administration) */
  @UI.label("SBC Control ID")
  @minLength(9)
  @maxLength(9)
  @pattern("^[0-9]{9}$")
  sbcControlId: string;

  /** This field is required. */
  @UI.label("1a. Do you certify that at the time of award your organization will meet the eligibility criteria for a small business as defined in the funding opportunity announcement?")
  eligibilityCertification: Questions.Types.YesNo;

  /** Enter the number of personnel anticipated to be employed by the small business at the time of award. This field is required. */
  @UI.label("1b. Anticipated Number of personnel to be employed at your organization at the time of award")
  @minValue(1)
  @maxValue(999)
  anticipatedPersonnel: integer;

  /** This field is required. */
  @UI.label("1c. Is your small business majority owned by venture capital operating companies, hedge funds, or private equity firms?")
  majorityVentureCapitalOwned: Questions.Types.YesNo;

  /** This field is required. */
  @UI.label("1d. Is your small business a Faculty or Student-Owned entity?")
  facultyOrStudentOwned: Questions.Types.YesNo;

  /** To find out if your business is in a HUBZone, use the mapping utility provided by the Small Business Administration at its web site: http://www.sba.gov */
  @UI.label("3. Are you located in a HUBZone?")
  hubZoneLocated: Questions.Types.YesNo;
}

// requiredWhen checks one field. A previous Yes to question 9 must not require a history after a switch to STTR.
@TypeSpec.JsonSchema.extension(
  "allOf",
  #[
    #{
      `if`: #{
        required: #["type", "phase_ii_awards_received"],
        properties: #{
          type: #{ `enum`: #["SBIR", "Both"] },
          phase_ii_awards_received: #{ `const`: true },
        },
      },
      then: #{ required: #["commercialization_history"] },
    }
  ]
)
model Program {
  /** This field is required. (See agency-specific instructions to determine whether a particular agency allows a single submission for both SBIR and STTR) */
  @UI.label("Program Type (select only one)")
  @UI.widget(Rendering.Widget.Radio)
  type: SbirProgramType;

  /** This field is required for Program Type SBIR or Both. */
  @UI.label("9. Have you received SBIR Phase II awards from the Federal Government? If yes, provide a company commercialization history in accordance with agency-specific instructions using this attachment")
  @Validation.required(
    When<Is<Program.type, "in", [SbirProgramType.SBIR, SbirProgramType.Both]>>
  )
  phaseIIAwardsReceived?: Questions.Types.YesNo;

  /** If you have answered "Yes" to question 9 above, please prepare a commercialization history in accordance with agency specific instructions, in a separate file. Saving the form removes this file if you select STTR only or answer No to question 9. */
  @UI.label("SBIR commercialization history")
  @UI.widget(Rendering.Widget.Attachment)
  @UI.enabled(When<Is<Program.phaseIIAwardsReceived, "eq", true>>)
  commercializationHistory?: Questions.Types.Attachment;

  /** This field is required for Program Type SBIR or Both. */
  @UI.label("10. Will the Project Director/Principal Investigator have his/her primary employment with the small business at the time of award?")
  @Validation.required(
    When<Is<Program.type, "in", [SbirProgramType.SBIR, SbirProgramType.Both]>>
  )
  principalInvestigatorPrimaryEmployment?: Questions.Types.YesNo;

  /** This field is required for Program Type STTR or Both. */
  @UI.label("11. Please indicate whether the answer to BOTH of the following questions is TRUE: (1) Does the Project Director/Principal Investigator have a formal appointment or commitment either with the small business directly (as an employee or a contractor) OR as an employee of the Research Institution, which in turn has made a commitment to the small business through the STTR application process; AND (2) Will the Project Director/Principal Investigator devote at least 10% effort to the proposed project?")
  @Validation.required(
    When<Is<Program.type, "in", [SbirProgramType.STTR, SbirProgramType.Both]>>
  )
  appointmentAndMinimumEffortCertified?: Questions.Types.YesNo;

  /** This field is required for Program Type STTR or Both. */
  @UI.label("12. In the joint research and development proposed in this project, does the small business perform at least 40% of the work and the research institution named in the application perform at least 30% of the work?")
  @Validation.required(
    When<Is<Program.type, "in", [SbirProgramType.STTR, SbirProgramType.Both]>>
  )
  smallBusinessAndInstitutionWorkSharesCertified?: Questions.Types.YesNo;

  /** Enter the UEI of the non-profit research partner for STTR. This field is required for Program Type STTR or Both. */
  @UI.label("13. Provide UEI of non-profit research partner for STTR")
  @Validation.required(
    When<Is<Program.type, "in", [SbirProgramType.STTR, SbirProgramType.Both]>>
  )
  researchPartnerUei?: Questions.Organizations.OrgUei;
}

model Project {
  federalSubcontracts: FederalSubcontracts;
  domesticResearch: DomesticResearch;
  equivalentFederalWork: EquivalentFederalWork;

  /** This field is required. */
  @UI.label("6. Disclosure Permission Statement: If this application does not result in an award, is the Government permitted to disclose the title of your proposed project, and the name, address, telephone number and email address of the official signing for the applicant organization to state-level economic development organizations that may be interested in contacting you for further information (e.g., possible collaborations, investment)?")
  disclosurePermitted: Questions.Types.YesNo;

  /** This field is required. */
  @UI.label("7. Does the application include a request of SBIR or STTR funds for Technical and Business Assistance (TABA)? If yes, please follow the agency specific instructions to provide the budget request and justification. (Please answer no if you plan to use the agency TABA vendor, which does not require you to include a request for TABA funds in your application.)")
  tabaFundsRequested: Questions.Types.YesNo;
}

model FederalSubcontracts {
  /** This field is required. */
  @UI.label("2. Does this application include subcontracts with Federal laboratories or any other Federal Government agencies?")
  answer: Questions.Types.YesNo;

  /** If you have answered "yes" to the question above, then please indicate the names of the applicable Federal laboratories or agencies, in the space provided. */
  @UI.label("If yes, insert the names of the Federal laboratories/agencies")
  @minLength(0)
  @maxLength(250)
  @Validation.required(When<Is<FederalSubcontracts.answer, "eq", true>>)
  @UI.enabled(When<Is<FederalSubcontracts.answer, "eq", true>>)
  @Validation.constraints(
    #{ minLength: 1 },
    When<Is<FederalSubcontracts.answer, "eq", true>>
  )
  laboratoryOrAgencyNames?: string;
}

model DomesticResearch {
  /** This field is required. */
  @UI.label("4. Will all research and development on the project be performed in its entirety in the United States?")
  answer: Questions.Types.YesNo;

  /** If you have answered "no" to question 4 above, please prepare an explanation of the research and development that is being performed outside the United States, in a separate file. If you change your answer to question 4 to Yes, saving the form removes this file. */
  @UI.label("Explanation for work outside the United States")
  @UI.widget(Rendering.Widget.Attachment)
  @Validation.required(When<Is<DomesticResearch.answer, "eq", false>>)
  @UI.enabled(When<Is<DomesticResearch.answer, "eq", false>>)
  explanation?: Questions.Types.Attachment;
}

model EquivalentFederalWork {
  /** This field is required. */
  @UI.label("5. Has the applicant and/or Program Director/Principal Investigator submitted proposals for essentially equivalent work under other Federal program solicitations or received other Federal awards for essentially equivalent work?")
  answer: Questions.Types.YesNo;

  /** If you have answered "yes" to question 5 above, then please indicate the names of the applicable Federal agencies, in the space provided. */
  @UI.label("If yes, insert the names of the other Federal agencies")
  @minLength(0)
  @maxLength(250)
  @Validation.required(When<Is<EquivalentFederalWork.answer, "eq", true>>)
  @UI.enabled(When<Is<EquivalentFederalWork.answer, "eq", true>>)
  @Validation.constraints(
    #{ minLength: 1 },
    When<Is<EquivalentFederalWork.answer, "eq", true>>
  )
  agencies?: string;
}
