import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";

import "./examples.tsp";
import "./fragments.tsp";

using SimplerForms;

namespace Forms.NSFCoverPage;

// The data only: how an applicant is shown it is `NSFCoverPageLayout`, in layout.tsp.
/** NSF Grant Application Cover Page, Grants.gov version 2.3. */
@Sgg.sync(#{
  instructions: "96d44a6b-3c07-4b1a-8ce9-e823c4f4bfae",
  xml: "mapping",
})
@Meta.form(#{ id: "nsf-cover-page", formName: "NSF Cover Page" })
@GrantsGov.form(#{
  legacyFormId: 827,
  shortFormName: "NSF_CoverPage_2_3",
  formVersion: "2.3",
  agencyCode: "SGG",
  ombNumber: "3145-0058",
  expirationDate: "2026-11-30",
})
@example(Examples.goali, #{ title: "GOALI proposal" })
@example(
  Examples.eagerWithTribalImpacts,
  #{ title: "EAGER proposal with tribal impacts" }
)
// The attachments some answers require: a type of proposal, or a checked other item.
@Validation.required(
  Path<[NSFCoverPage.attachments, NSFAttachments.goaliLetter]>,
  When<Is<NSFCoverPage.proposalType, "eq", NSFProposalType.GOALI>>
)
@Validation.required(
  Path<[NSFCoverPage.attachments, NSFAttachments.concurrenceEmail]>,
  When<Is<
    NSFCoverPage.proposalType,
    "in",
    [NSFProposalType.RAPID, NSFProposalType.EAGER, NSFProposalType.RAISE]
  >>
)
@Validation.required(
  Path<[NSFCoverPage.attachments, NSFAttachments.tribalImpacts1]>,
  When<Is<
    Path<[NSFCoverPage.otherInformation, NSFOtherInformation.tribalImpacts]>,
    "eq",
    true
  >>
)
model NSFCoverPage {
  opportunity: NSFOpportunity;
  unit: NSFUnit;

  /** Check here if you are currently serving (or have previously served) as PI, co-PI or Program Director (PD) on any federally funded project. */
  @UI.label("Check here if you are currently serving (or have previously served) as a PI, co-PI or Program Director (PD) on any Federally funded project.")
  @UI.widget(Rendering.Widget.Checkbox)
  currentOrPreviousPI?: boolean;

  @UI.label("Check Appropriate Box (es) if this proposal includes any of the items listed below.")
  otherInformation?: NSFOtherInformation;

  attachments: NSFAttachments;

  /** Select one. This field is required. */
  @UI.label("11. Type of Proposal (select one)")
  @UI.widget(Rendering.Widget.Select)
  proposalType: NSFProposalType;

  /** Provide the 9 character NSF ID associated with the AOR for this application. This field is required. */
  @UI.label("NSF ID")
  @pattern("^[0-9A-Z]{9}$")
  aorNsfId: string;
}
