import "./examples.tsp";
import "form-library-xml";
import "simpler-forms";
import "#forms/index.tsp";
using SimplerForms;
namespace Forms.PHSAssignmentRequest;

@Meta.role(ResponseRole.applicantInput)
@minLength(0)
@maxLength(7)
@UI.widget(Rendering.Widget.Text)
scalar AwardingComponentSuggestion extends string;

@Meta.role(ResponseRole.applicantInput)
@minLength(0)
@maxLength(20)
// DAT A-3-0 / PDF instructions: remove spaces, hyphens and parentheses.
@pattern("^[^\\s()\\-]*$")
@UI.widget(Rendering.Widget.Text)
scalar StudySectionSuggestion extends string;

@Meta.role(ResponseRole.applicantInput)
@minLength(0)
@maxLength(40)
@UI.widget(Rendering.Widget.Text)
scalar ScientificExpertise extends string;

@Meta.form(#{
  id: "phs-assignment-request-form",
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
@example(Examples.empty, #{ title: "No assignment suggestions" })
@example(
  Examples.sparse,
  #{ title: "Assignment suggestions with an empty slot" }
)
@example(Examples.full, #{ title: "All assignment suggestions" })
model PHSAssignmentRequest {
  @UI.label("Suggested awarding component 1")
  suggestedAwardingComponent1?: AwardingComponentSuggestion;

  @UI.label("Suggested awarding component 2")
  suggestedAwardingComponent2?: AwardingComponentSuggestion;

  @UI.label("Suggested awarding component 3")
  suggestedAwardingComponent3?: AwardingComponentSuggestion;

  @UI.label("Suggested study section 1")
  suggestedStudySection1?: StudySectionSuggestion;

  @UI.label("Suggested study section 2")
  suggestedStudySection2?: StudySectionSuggestion;

  @UI.label("Suggested study section 3")
  suggestedStudySection3?: StudySectionSuggestion;

  @UI.label("Rationale for assignment suggestions")
  @Meta.role(ResponseRole.applicantInput)
  @minLength(0)
  @maxLength(1000)
  @UI.widget(Rendering.Widget.TextArea)
  rationaleSuggestions?: string;

  @UI.label("Scientific expertise 1")
  expertise1?: ScientificExpertise;

  @UI.label("Scientific expertise 2")
  expertise2?: ScientificExpertise;

  @UI.label("Scientific expertise 3")
  expertise3?: ScientificExpertise;

  @UI.label("Scientific expertise 4")
  expertise4?: ScientificExpertise;

  @UI.label("Scientific expertise 5")
  expertise5?: ScientificExpertise;

  @UI.label("Individuals who should not review and why")
  @Meta.role(ResponseRole.applicantInput)
  @minLength(0)
  @maxLength(1000)
  @UI.widget(Rendering.Widget.TextArea)
  notReview?: string;
}
