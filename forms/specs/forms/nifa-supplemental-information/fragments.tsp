import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/opportunity/index.tsp";
import "#questions/organization/applicant-type.tsp";
import "#questions/types/attachment.tsp";
import "#questions/types/yes-no.tsp";

using SimplerForms;

namespace Forms.NIFASupplementalInfo;

// =============================================================================
// OPPORTUNITY AND PROGRAM
// =============================================================================

// Grants.gov fills the opportunity from the application cover sheet. The applicant enters
// the program from the announcement.
model NIFAOpportunity {
  /** Pre-populated from the Application cover sheet. */
  @UI.label("Funding Opportunity Name")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Sgg.prePopulate(Sgg.PrePopulationRule.opportunityTitle)
  title: Questions.Opportunities.OpportunityTitle;

  /** Pre-populated from the Application cover sheet. */
  @UI.label("Funding Opportunity Number")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Sgg.prePopulate(Sgg.PrePopulationRule.opportunityNumber)
  number: Questions.Opportunities.OpportunityNumber;

  /** Enter the name of the program to which you are applying exactly as instructed in the full announcement. */
  @UI.label("Program Code Name")
  @minLength(1)
  @maxLength(80)
  programName: string;

  /** Enter the program code to which you are applying exactly as instructed in the full announcement. This code is used to route proposals within the agency. */
  @UI.label("Program Code")
  @minLength(1)
  @maxLength(5)
  programCode: string;
}

// =============================================================================
// APPLICANT
// =============================================================================

// The DAT copies the type of applicant from the SF-424 (#13669); until then the applicant
// selects it.
model NIFAApplicant {
  /** Select the type of applicant. */
  @UI.label("3. Type of Applicant")
  @UI.widget(Rendering.Widget.Select)
  type: Questions.Organizations.ApplicantType;

  /** Select one of the following options if the type of applicant is H: Public/State Controlled Institution of Higher Education or X: Other (specify). */
  @UI.visible(
    When<Is<
      NIFAApplicant.type,
      "in",
      [
        Questions.Organizations.ApplicantType.H,
        Questions.Organizations.ApplicantType.X
      ]
    >>
  )
  @Validation.required(
    When<Or<[
      Is<NIFAApplicant.type, "eq", Questions.Organizations.ApplicantType.H>,
      Is<NIFAApplicant.type, "eq", Questions.Organizations.ApplicantType.X>
    ]>>
  )
  @UI.label("4. Additional Applicant Types")
  @UI.widget(Rendering.Widget.Select)
  additionalType?: NIFAAdditionalApplicantType;

  @UI.label("5. Supplemental Applicant Types (Check all that apply)")
  @UI.widget(Rendering.Widget.CheckboxGroup)
  @maxItems(12)
  @TypeSpec.JsonSchema.extension("uniqueItems", true)
  supplementalTypes?: NIFASupplementalApplicantType[];

  /** If the legal applicant has an ASAP ID select yes. If it does not select no. */
  @UI.label("Does the legal applicant have an active Automated Standard Application for Payments (ASAP) Recipient Identification Number for NIFA awards?")
  hasAsapId: Questions.Types.YesNo;

  /** Enter the ASAP ID to be used in the event of an award. */
  @UI.visible(When<Is<NIFAApplicant.hasAsapId, "eq", true>>)
  @Validation.required(When<Is<NIFAApplicant.hasAsapId, "eq", true>>)
  @UI.label("What is the ASAP Recipient ID (which corresponds with this applications's DUNS and EIN) to be used in the event of an award?")
  @minLength(1)
  @maxLength(8)
  asapRecipientId?: string;
}

// The XSD writes each designation as a Yes/No element of its own.
enum NIFASupplementalApplicantType {
  alaskaNativeServing: "Alaska Native-Serving Institution",
  cooperativeExtensionService: "Cooperative Extension Service",
  hispanicServing: "Hispanic-Serving Institution",
  historicallyBlack: "Historically Black College or University (other than 1890)",
  minorityServing: "Minority-Serving Institution",
  nativeHawaiianServing: "Native Hawaiian-Serving Institution",
  communityCollege: "Public Nonprofit Junior or Community College",
  publicSecondarySchool: "Public Secondary School",
  schoolOfForestry: "School of Forestry",
  agriculturalExperimentStation: "State Agricultural Experiment Station",
  tribalCollege: "Tribal College (other than 1994)",
  veterinarySchool: "Veterinary School or College",
}

// =============================================================================
// ANSWER TYPES
// =============================================================================

// The DAT limits type H to the land-grant choices and Other. The form can't narrow a
// dropdown's options from another answer yet, so it offers every choice for H and X.
enum NIFAAdditionalApplicantType {
  USDAAgency: "USDA Agency",
  OtherFederalAgency: "Other Federal Agency",
  LandGrant1862: "1862 Land-Grant University",
  LandGrant1890: "1890 Land-Grant University (including Tuskegee University & West Virginia State University)",
  LandGrant1994: "1994 Land-Grant University",
  Other: "Other",
}
