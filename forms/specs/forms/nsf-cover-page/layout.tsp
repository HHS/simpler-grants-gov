import "simpler-forms";

import "./form.tsp";

using SimplerForms;

namespace Forms.NSFCoverPage;

// =============================================================================
// FORM LAYOUT
// =============================================================================

// One section per numbered paper item, in DAT order. The tribal attachments are enabled
// only when their item in Other Information is checked.
@UI.layout(NSFCoverPage)
model NSFCoverPageLayout {
  /** Please complete the following NSF forms in conjunction with the relevant Research and Related forms. */
  @UI.label("1. Funding Opportunity Number")
  opportunity: {
    @UI.flatten
    opportunity: NSFCoverPage.opportunity;
  };

  /** Go to [https://www.fastlane.nsf.gov/pgmannounce.jsp](https://www.fastlane.nsf.gov/pgmannounce.jsp) and follow the instructions to find the Division and Program Information for this funding opportunity. */
  @UI.label("2. NSF Unit Consideration")
  unit: {
    @UI.flatten
    unit: NSFCoverPage.unit;
  };

  @UI.label("3. Principal Investigator (PI) Information")
  principalInvestigator: {
    currentOrPreviousPI: NSFCoverPage.currentOrPreviousPI;
  };

  @UI.label("4. Other Information")
  otherInformation: {
    otherInformation: NSFCoverPage.otherInformation;
  };

  /** Attach PDF files only for any attachments below. */
  @UI.label("5. Additional Single-Copy Documents")
  @UI.field(NSFCoverPage.attachments)
  attachments: {
    singleCopyDocuments: NSFAttachments.singleCopyDocuments;
  };

  @UI.label("6. Data Management and Sharing Plan")
  dataManagementPlan: {
    dataManagementPlan: NSFCoverPage.attachments::type.dataManagementPlan;
  };

  /** The Mentoring Plan, required for proposals that request funding to support postdoctoral researchers, and Graduate students (PAPPG Chapter II.D.2.i) */
  @UI.label("7. Mentoring Plan")
  mentoringPlan: {
    mentoringPlan: NSFCoverPage.attachments::type.mentoringPlan;
  };

  @UI.label("8. GOALI - Industrial PI Confirmation Letter")
  goaliLetter: {
    goaliLetter: NSFCoverPage.attachments::type.goaliLetter;
  };

  @UI.label("9. RAPID, EAGER or RAISE - Program Officer Concurrence Email")
  concurrenceEmail: {
    concurrenceEmail: NSFCoverPage.attachments::type.concurrenceEmail;
  };

  @UI.label("10. Potential Impacts on Tribal Nations")
  tribalImpacts: {
    @UI.enabled(
      When<Is<
        Path<[
          NSFCoverPage.otherInformation,
          NSFOtherInformation.tribalImpacts
        ]>,
        "eq",
        true
      >>
    )
    tribalImpacts1: NSFCoverPage.attachments::type.tribalImpacts1;

    @UI.enabled(
      When<Is<
        Path<[
          NSFCoverPage.otherInformation,
          NSFOtherInformation.tribalImpacts
        ]>,
        "eq",
        true
      >>
    )
    tribalImpacts2: NSFCoverPage.attachments::type.tribalImpacts2;
  };

  @UI.label("11. Type of Proposal")
  proposalType: {
    proposalType: NSFCoverPage.proposalType;
  };

  /** Provide the NSF ID associated with the AOR for this application: */
  @UI.label("12. Authorized Representative (AOR)")
  aor: {
    aorNsfId: NSFCoverPage.aorNsfId;
  };
}
