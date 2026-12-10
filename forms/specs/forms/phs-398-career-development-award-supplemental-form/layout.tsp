import "simpler-forms";
import "./form.tsp";
using SimplerForms;
namespace Forms.Phs398CareerDevelopmentAwardSupplemental;

@UI.layout(Form)
model FormLayout {
  /** Attach an Introduction to Application for Resubmission and Revision applications. */
  @UI.label("Introduction")
  section1: {
    introductionToApplication: Form.introductionToApplication;
  };

  @UI.label("Candidate Section")
  section2: {
    candidateInformationAndGoals: Form.candidateInformationAndGoals;
  };

  /** Research Strategy is required. Include the Progress Report Publication List for Renewal applications. It is optional for Resubmission. */
  @UI.label("Research Plan Section")
  section3: {
    specificAims: Form.specificAims;
    researchStrategy: Form.researchStrategy;
    progressReportPublicationList: Form.progressReportPublicationList;
    responsibleConductOfResearch: Form.responsibleConductOfResearch;
  };

  @UI.label("Other Candidate Information Section")
  section4: {
    mentoringPlan: Form.mentoringPlan;
  };

  @UI.label("Mentor, Co-Mentor, Consultant, Collaborators Section")
  section5: {
    statementsOfSupport: Form.statementsOfSupport;
    lettersOfSupport: Form.lettersOfSupport;
  };

  @UI.label("Environment and Institutional Commitment to the Candidate Section")
  section6: {
    institutionalEnvironment: Form.institutionalEnvironment;
    institutionalCommitment: Form.institutionalCommitment;
    candidatesContribution: Form.candidatesContribution;
  };

  /** Include Vertebrate Animals if you answered Yes to the animals-used question on R&R Other Project Information. */
  @UI.label("Other Research Plan Section")
  section7: {
    vertebrateAnimals: Form.vertebrateAnimals;
    selectAgentResearch: Form.selectAgentResearch;
    consortiumContractualArrangements: Form.consortiumContractualArrangements;
    resourceSharingPlans: Form.resourceSharingPlans;
    otherPlans: Form.otherPlans;
    keyBiologicalAndOrChemicalResources: Form.keyBiologicalAndOrChemicalResources;
  };

  @UI.label("Appendix")
  section8: {
    appendix: Form.appendix;
  };

  @UI.label("Citizenship")
  section9: {
    isUsCitizenOrNational: Form.isUsCitizenOrNational;
    nonUsCitizenshipStatus: Form.nonUsCitizenshipStatus;
    permanentResidentByAward: Form.permanentResidentByAward;
  };

  /**
   * Public reporting burden for this collection of information is estimated to average 10 hours per response, including the time for reviewing instructions, searching existing data sources, gathering and maintaining the data needed, and completing and reviewing the collection of information. An agency may not conduct or sponsor, and a person is not required to respond to, a collection of information unless it displays a currently valid OMB control number. Send comments regarding this burden estimate or any other aspect of this collection of information, including suggestions for reducing this burden, to: NIH, Project Clearance Branch, 6705 Rockledge Drive, MSC 7974, Bethesda, MD 20892-7974, ATTN: PRA (0925-0001). Do not return the completed form to this address.
   */
  @UI.label("Burden Statement")
  burdenStatement: {};
}
