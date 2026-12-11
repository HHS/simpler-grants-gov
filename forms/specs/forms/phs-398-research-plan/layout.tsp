import "simpler-forms";
import "./form.tsp";
using SimplerForms;
namespace Forms.Phs398ResearchPlan;

@UI.layout(Phs398ResearchPlan)
model Phs398ResearchPlanLayout {
  /** Include an Introduction to Application for Resubmission or Revision applications. */
  @UI.label("Introduction")
  section1: {
    introductionToApplication: Phs398ResearchPlan.introductionToApplication;
  };

  /** Research Strategy is required: Follow the instructions provided in the Application Guide and the FOA regarding the content of the Research Strategy attachment. Unless specified otherwise in the FOA, follow the page limits for the Research Strategy in the table of page limits found in the Application Guide.  Save the information in a single file and click the Add Attachment button to complete this entry. Include a Progress Report Publication List for Renewal applications. Numeric page limits depend on the applicable Application Guide, FOA and agency instructions. */
  @UI.label("Research Plan Section")
  section2: {
    specificAims: Phs398ResearchPlan.specificAims;
    researchStrategy: Phs398ResearchPlan.researchStrategy;
    progressReportPublicationList: Phs398ResearchPlan.progressReportPublicationList;
  };

  /** Include Vertebrate Animals when you selected Yes to animals used on R&R Other Project Information. Prepare each supporting document for its named purpose and follow agency instructions. */
  @UI.label("Other Research Plan Section")
  section3: {
    vertebrateAnimals: Phs398ResearchPlan.vertebrateAnimals;
    selectAgentResearch: Phs398ResearchPlan.selectAgentResearch;
    multiplePdPiLeadershipPlan: Phs398ResearchPlan.multiplePdPiLeadershipPlan;
    consortiumContractualArrangements: Phs398ResearchPlan.consortiumContractualArrangements;
    lettersOfSupport: Phs398ResearchPlan.lettersOfSupport;
    resourceSharingPlans: Phs398ResearchPlan.resourceSharingPlans;
    otherPlans: Phs398ResearchPlan.otherPlans;
    keyBiologicalAndOrChemicalResources: Phs398ResearchPlan.keyBiologicalAndOrChemicalResources;
  };

  /** Attach up to ten PDF files in the order required by the funding opportunity and agency instructions. */
  @UI.label("Appendix")
  section4: {
    appendix: Phs398ResearchPlan.appendix;
  };

  /**
   * Public reporting burden for this collection of information is estimated to average 10 hours per response, including the time for reviewing instructions, searching existing data sources, gathering and maintaining the data needed, and completing and reviewing the collection of information. An agency may not conduct or sponsor, and a person is not required to respond to, a collection of information unless it displays a currently valid OMB control number. Send comments regarding this burden estimate or any other aspect of this collection of information, including suggestions for reducing this burden, to: NIH, Project Clearance Branch, 6705 Rockledge Drive, MSC 7974, Bethesda, MD 20892-7974, ATTN: PRA (0925-0001). Do not return the completed form to this address.
   */
  @UI.label("Burden Statement")
  burdenStatement: {};
}
