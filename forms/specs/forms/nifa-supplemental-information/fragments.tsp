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
  /** Pre-populated from the Application cover sheet. This field is required. */
  @UI.label("Funding Opportunity Name")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Sgg.prePopulate(Sgg.PrePopulationRule.opportunityTitle)
  title: Questions.Opportunities.OpportunityTitle;

  /** Pre-populated from the Application cover sheet. This field is required. */
  @UI.label("Funding Opportunity Number")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Sgg.prePopulate(Sgg.PrePopulationRule.opportunityNumber)
  number: Questions.Opportunities.OpportunityNumber;

  /** Enter the name of the program to which you are applying exactly as instructed in the full announcement. This field is required. */
  @UI.label("Program Code Name")
  @minLength(1)
  @maxLength(80)
  programName: string;

  /** Enter the program code to which you are applying exactly as instructed in the full announcement. This code is used to route proposals within the agency. This field is required. */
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
  @UI.enabled(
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
  supplementalTypes?: NIFASupplementalApplicantTypes;

  /** If the legal applicant has an ASAP ID select yes. If it does not select no. This field is required. */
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

// Each designation is written as a Yes/No element of its own.
model NIFASupplementalApplicantTypes {
  /** Check to select. */
  @UI.label("Alaska Native-Serving Institution")
  @UI.widget(Rendering.Widget.Checkbox)
  alaskaNativeServing?: boolean;

  /** Check to select. */
  @UI.label("Cooperative Extension Service")
  @UI.widget(Rendering.Widget.Checkbox)
  cooperativeExtensionService?: boolean;

  /** Check to select. */
  @UI.label("Hispanic-Serving Institution")
  @UI.widget(Rendering.Widget.Checkbox)
  hispanicServing?: boolean;

  /** Check to select. */
  @UI.label("Historically Black College or University (other than 1890)")
  @UI.widget(Rendering.Widget.Checkbox)
  historicallyBlack?: boolean;

  /** Check to select. */
  @UI.label("Minority-Serving Institution")
  @UI.widget(Rendering.Widget.Checkbox)
  minorityServing?: boolean;

  /** Check to select. */
  @UI.label("Native Hawaiian-Serving Institution")
  @UI.widget(Rendering.Widget.Checkbox)
  nativeHawaiianServing?: boolean;

  /** Check to select. */
  @UI.label("Public Nonprofit Junior or Community College")
  @UI.widget(Rendering.Widget.Checkbox)
  communityCollege?: boolean;

  /** Check to select. */
  @UI.label("Public Secondary School")
  @UI.widget(Rendering.Widget.Checkbox)
  publicSecondarySchool?: boolean;

  /** Check to select. */
  @UI.label("School of Forestry")
  @UI.widget(Rendering.Widget.Checkbox)
  schoolOfForestry?: boolean;

  /** Check to select. */
  @UI.label("State Agricultural Experiment Station")
  @UI.widget(Rendering.Widget.Checkbox)
  agriculturalExperimentStation?: boolean;

  /** Check to select. */
  @UI.label("Tribal College (other than 1994)")
  @UI.widget(Rendering.Widget.Checkbox)
  tribalCollege?: boolean;

  /** Check to select. */
  @UI.label("Veterinary School or College")
  @UI.widget(Rendering.Widget.Checkbox)
  veterinarySchool?: boolean;
}

// =============================================================================
// ANSWER TYPES
// =============================================================================

// The DAT offers only the land-grant choices and Other when the type of applicant is H.
enum NIFAAdditionalApplicantType {
  USDAAgency: "USDA Agency",
  OtherFederalAgency: "Other Federal Agency",
  LandGrant1862: "1862 Land-Grant University",
  LandGrant1890: "1890 Land-Grant University (including Tuskegee University & West Virginia State University)",
  LandGrant1994: "1994 Land-Grant University",
  Other: "Other",
}
