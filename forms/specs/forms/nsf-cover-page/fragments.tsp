import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/opportunity/index.tsp";
import "#questions/types/attachment.tsp";

using SimplerForms;

namespace Forms.NSFCoverPage;

// =============================================================================
// OPPORTUNITY
// =============================================================================

model NSFOpportunity {
  /** Pre-populated by Grants.gov. This field is required. */
  @UI.label("Funding Opportunity Number")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Sgg.prePopulate(Sgg.PrePopulationRule.opportunityNumber)
  number: Questions.Opportunities.OpportunityNumber;

  /** Closing date for this proposal, pre-populated by Grants.gov. This field is required. */
  @UI.label("Opportunity closing date")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Sgg.prePopulate(Sgg.PrePopulationRule.competitionClosingDate)
  closingDate: plainDate;
}

// =============================================================================
// NSF UNIT
// =============================================================================

model NSFUnit {
  /** Enter the NSF division code for this funding opportunity. This is a required field. */
  @UI.label("Division Code")
  @minLength(1)
  @maxLength(8)
  divisionCode: string;

  /** Enter the NSF division name for this funding opportunity. */
  @UI.label("Division Name")
  @minLength(1)
  @maxLength(30)
  divisionName?: string;

  /** Enter the NSF program code for this funding opportunity. This is a required field. */
  @UI.label("Program Code")
  @pattern("^(?:[0-9A-Za-z]{4}|[0-9A-Za-z]{6})$")
  programCode: string;

  /** Enter the NSF program name for this program announcement. */
  @UI.label("Program Name")
  @minLength(1)
  @maxLength(30)
  programName?: string;
}

// =============================================================================
// OTHER INFORMATION
// =============================================================================

// Each item is written as a Yes/No element of its own.
model NSFOtherInformation {
  /** Check box if Beginning investigator. PIs who are beginning investigators are individuals who have not been a principal investigator (PI) or co-principal investigator (co-PI) on a federally funded award with the exception of doctoral dissertation, postdoctoral fellowship or research planning grants. */
  @UI.label("Beginning Investigator (Proposal & Award Policies & Procedures Guide (PAPPG II.E.2))")
  @UI.widget(Rendering.Widget.Checkbox)
  beginningInvestigator?: boolean;

  /** Check box for Disclosure of Lobbying Activities. This certification is required for an award of a Federal contract, grant or cooperative agreement exceeding $100,000 and for an award of a Federal loan or a commitment providing for the United States to insure or guarantee a loan exceeding $150,000. For more information on Disclosure of Lobbying Activities, go to: https://www.nsf.gov/publications/pub_summ.jsp?ods_key=papp */
  @UI.label("Disclosure of Lobbying Activities (PAPPG II.D.1.d)")
  @UI.widget(Rendering.Widget.Checkbox)
  lobbyingDisclosure?: boolean;

  /** Check box if this is an Accomplishment-Based Renewal. For more information on Accomplishment-Based Renewals, go to: https://www.nsf.gov/publications/pub_summ.jsp?ods_key=papp */
  @UI.label("Accomplishment-Based Renewal (PAPPG Chapter V.B)")
  @UI.widget(Rendering.Widget.Checkbox)
  accomplishmentBasedRenewal?: boolean;

  /** Check box if Funding of an International Branch Campus of a U.S. IHE. */
  @UI.label("Funding of an International Branch Campus of a U.S. IHE (PAPPG Chapter I.E.1)")
  @UI.widget(Rendering.Widget.Checkbox)
  internationalBranchCampus?: boolean;

  /** Check box if Funding of a Foreign Organization or Foreign Individual. */
  @UI.label("Funding of a Foreign Organization or Foreign Individual (PAPPG I.E.2.c)")
  @UI.widget(Rendering.Widget.Checkbox)
  foreignOrganization?: boolean;

  /** Check box if Potential Life Sciences Dual Use Research of Concern. */
  @UI.label("Potential Life Sciences Dual Use Research of Concern (PAPPG II.E.6 & XI.B.5)")
  @UI.widget(Rendering.Widget.Checkbox)
  dualUseResearch?: boolean;

  /** Check box if Off-Campus or Off-Site Research. */
  @UI.label("Off-Campus or Off-Site Research (PAPPG II.D.1.d (viii) & II.E.9)")
  @UI.widget(Rendering.Widget.Checkbox)
  offSiteResearch?: boolean;

  /** Potential Impacts on Tribal Nations' must be checked if Tribal resources or interests may be impacted by proposed research. */
  @UI.label("Potential Impacts on Tribal Nations")
  @UI.widget(Rendering.Widget.Checkbox)
  tribalImpacts?: boolean;
}

// =============================================================================
// ATTACHMENTS
// =============================================================================

model NSFAttachments {
  /** Attach PDF files for Additional Single-Copy Documents. For more information on Additional Single-Copy Documents, go to: https://www.nsf.gov/publications/pub_summ.jsp?ods_key=papp */
  @UI.label("5. Additional Single-Copy Documents")
  @UI.widget(Rendering.Widget.AttachmentArray)
  @maxItems(100)
  singleCopyDocuments?: Questions.Types.Attachment[];

  // Optional for a pre-application on the SF-424 (R&R). Until forms can read each other's
  // answers (#13669), the form requires it for every submission type.
  /** Attach PDF file for the Data Management and Sharing Plan. For more information on the Data Management and Sharing Plan, go to: https://new.nsf.gov/policies/pappg/24-1 */
  @UI.label("6. Data Management and Sharing Plan")
  dataManagementPlan: Questions.Types.Attachment;

  /** Per the NSF Proposal & Award Policies & Procedures Guide (PAPPG) Chapter II.D.2.i , each proposal that requests funding to support postdoctoral researchers and graduate students must include a mentoring plan of up to one page. Unless otherwise specified in the solicitation, the mentoring plan may not exceed the one page limitation. Proposals containing mentoring plans that exceed one page may be returned without review if this issue is not corrected prior to proposal submission. */
  @UI.label("7. Mentoring Plan")
  mentoringPlan?: Questions.Types.Attachment;

  /** Attach PDF file for the GOALI - Industrial PI Confirmation Letter. */
  @UI.label("8. GOALI - Industrial PI Confirmation Letter")
  goaliLetter?: Questions.Types.Attachment;

  /** Attach PDF file for the RAPID, EAGER or RAISE - Program Officer Concurrence Email. */
  @UI.label("9. RAPID, EAGER or RAISE - Program Officer Concurrence Email")
  concurrenceEmail?: Questions.Types.Attachment;

  /** Attach PDF file for the Potential Impacts on Tribal Nations - Attachment 1. This field is required. */
  @UI.label("10. Potential Impacts on Tribal Nations - Attachment 1")
  tribalImpacts1?: Questions.Types.Attachment;

  /** Attach PDF file for the Potential Impacts on Tribal Nations - Attachment 2. */
  @UI.label("10. Potential Impacts on Tribal Nations - Attachment 2")
  tribalImpacts2?: Questions.Types.Attachment;
}

// =============================================================================
// ANSWER TYPES
// =============================================================================

enum NSFProposalType {
  Research: "Research",
  RAPID: "RAPID",
  EAGER: "EAGER",
  RAISE: "RAISE",
  GOALI: "GOALI",
  IdeasLab: "Ideas Lab",
  FASED: "FASED",
  Conference: "Conference",
  Equipment: "Equipment",
  Travel: "Travel",
  Center: "Center",
  ResearchInfrastructure: "Research Infrastructure",
  Fellowship: "Fellowship",
}
