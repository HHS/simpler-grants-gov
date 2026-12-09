import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";

import "./examples.tsp";

using SimplerForms;

namespace Forms.PHSAssignmentRequest;

// The data only: how an applicant is shown it is `PHSAssignmentRequestLayout`, in layout.tsp.
// Each suggestion list is written to numbered XSD elements, one per entry.
/** PHS Assignment Request Form, Grants.gov version 4.0. */
@Sgg.sync(#{
  instructions: "e268b230-3ee8-425a-ad9b-008581fe7747",
  xml: "mapping",
})
@Meta.form(#{
  id: "phs-assignment-request",
  formName: "PHS Assignment Request Form",
})
@GrantsGov.form(#{
  legacyFormId: 833,
  shortFormName: "PHS_AssignmentRequestForm_4_0",
  formVersion: "4.0",
  agencyCode: "SGG",
  ombNumber: "0925-0001",
  expirationDate: "2027-12-31",
})
@example(Examples.everySuggestion, #{ title: "Every suggestion" })
@example(Examples.studySectionOnly, #{ title: "One study section" })
model PHSAssignmentRequest {
  /** Enter suggestion for awarding component (e.g., NCI). All requests will be considered; however, assignment requests cannot always be honored. */
  @UI.label("Suggested Awarding Components")
  @maxItems(3)
  awardingComponents?: AwardingComponent[];

  /** Enter suggested study section (e.g., AIRT). All suggestions will be considered; however, study section requests cannot always be honored. Entry limited to 20 characters. */
  @UI.label("Suggested Study Sections")
  @maxItems(3)
  studySections?: StudySection[];

  /** Entry is limited to 1000 characters. */
  @UI.label("Explain why you think the suggestions are appropriate. If you contacted NIH staff, list their name(s).")
  @UI.widget(Rendering.Widget.TextArea)
  @minLength(1)
  @maxLength(1000)
  rationale?: string;

  /** Enter scientific area of expertise needed to review your application. */
  @UI.label("Scientific Areas of Expertise")
  @maxItems(5)
  expertise?: ExpertiseArea[];

  /** Entry is limited to 1000 characters. */
  @UI.label("Individuals who should not review your application and why")
  @UI.widget(Rendering.Widget.TextArea)
  @minLength(1)
  @maxLength(1000)
  reviewersToAvoid?: string;
}

/** An NIH Institute or Center's short abbreviation, e.g., NCI. */
@minLength(1)
@maxLength(7)
scalar AwardingComponent extends string;

/** A study section's short code, e.g., AIRT. */
@minLength(1)
@maxLength(20)
scalar StudySection extends string;

/** A scientific area of expertise, not a person's name. */
@minLength(1)
@maxLength(40)
scalar ExpertiseArea extends string;
