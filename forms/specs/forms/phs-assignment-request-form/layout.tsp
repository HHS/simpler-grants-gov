import "simpler-forms";
import "./form.tsp";
using SimplerForms;
namespace Forms.PHSAssignmentRequest;

@UI.layout(PHSAssignmentRequest)
model PHSAssignmentRequestLayout {
  /** All fields are optional. Enter the short abbreviation for each awarding component, such as NCI (up to 7 characters). Suggest components listed in the funding opportunity, or enter an appropriate Notice of Special Interest in Box 4B of the R&R Cover Form. NIH considers suggestions but may assign your application elsewhere. */
  @UI.label("Awarding component assignment suggestions")
  awardingComponents: {
    suggestedAwardingComponent1: PHSAssignmentRequest.suggestedAwardingComponent1;
    suggestedAwardingComponent2: PHSAssignmentRequest.suggestedAwardingComponent2;
    suggestedAwardingComponent3: PHSAssignmentRequest.suggestedAwardingComponent3;
  };

  /** Enter one study section code per box, such as AIRT or CAMP. Use up to 20 characters. Remove spaces, hyphens, and parentheses. Enter the code only. Leave these boxes blank if you are responding to a Request for Applications (RFA). See NIH’s PHS Assignment Information page for study section codes and awarding component abbreviations. */
  @UI.label("Study section assignment suggestions")
  studySections: {
    suggestedStudySection1: PHSAssignmentRequest.suggestedStudySection1;
    suggestedStudySection2: PHSAssignmentRequest.suggestedStudySection2;
    suggestedStudySection3: PHSAssignmentRequest.suggestedStudySection3;
  };

  /** Explain why you made these suggestions. If you contacted NIH staff, include their names. Use up to 1,000 characters. */
  @UI.label("Rationale for assignment suggestions")
  rationale: {
    rationaleSuggestions: PHSAssignmentRequest.rationaleSuggestions;
  };

  /** List the scientific expertise needed to review your application. Use up to 40 characters per entry. Leave out individual names. */
  @UI.label("Scientific areas of expertise")
  expertise: {
    expertise1: PHSAssignmentRequest.expertise1;
    expertise2: PHSAssignmentRequest.expertise2;
    expertise3: PHSAssignmentRequest.expertise3;
    expertise4: PHSAssignmentRequest.expertise4;
    expertise5: PHSAssignmentRequest.expertise5;
  };

  /** List anyone who should not review your application and explain why. Include their name and affiliation so NIH staff can identify them. Use up to 1,000 characters. */
  @UI.label("Individuals who should not review")
  exclusions: {
    notReview: PHSAssignmentRequest.notReview;
  };
}
