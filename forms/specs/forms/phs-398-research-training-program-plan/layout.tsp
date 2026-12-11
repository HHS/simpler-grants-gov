import "simpler-forms";
import "./form.tsp";
using SimplerForms;
namespace Forms.Phs398ResearchTrainingProgramPlan;

@UI.layout(Phs398ResearchTrainingProgramPlan)
model Phs398ResearchTrainingProgramPlanLayout {
  /** Include an Introduction to Application for Resubmission or Revision applications. */
  @UI.label("Introduction")
  section1: {
    introductionToApplication: Phs398ResearchTrainingProgramPlan.introductionToApplication;
  };

  /** Attach the required Program Plan. Include a Progress Report for a Renewal application. For a Resubmission it is optional. For other application types it does not apply. */
  @UI.label("Training Program Section")
  section2: {
    programPlan: Phs398ResearchTrainingProgramPlan.programPlan;
    responsibleConductOfResearch: Phs398ResearchTrainingProgramPlan.responsibleConductOfResearch;
    methodsForEnhancingReproducibility: Phs398ResearchTrainingProgramPlan.methodsForEnhancingReproducibility;
    multiplePdPiLeadershipPlan: Phs398ResearchTrainingProgramPlan.multiplePdPiLeadershipPlan;
    progressReport: Phs398ResearchTrainingProgramPlan.progressReport;
  };

  /** Prepare each applicable faculty, support and training-record document for its named purpose. Follow funding opportunity and agency instructions. */
  @UI.label("Faculty, Trainees and Training Record Section")
  section3: {
    participatingFacultyBiosketches: Phs398ResearchTrainingProgramPlan.participatingFacultyBiosketches;
    lettersOfSupport: Phs398ResearchTrainingProgramPlan.lettersOfSupport;
    dataTables: Phs398ResearchTrainingProgramPlan.dataTables;
  };

  /** Include Vertebrate Animals when you selected Yes to “Are Vertebrate Animals Used?” on R&R Other Project Information. Prepare each other applicable document for its named purpose and follow agency instructions. */
  @UI.label("Other Training Program Section")
  section4: {
    vertebrateAnimals: Phs398ResearchTrainingProgramPlan.vertebrateAnimals;
    selectAgentResearch: Phs398ResearchTrainingProgramPlan.selectAgentResearch;
    consortiumContractualArrangements: Phs398ResearchTrainingProgramPlan.consortiumContractualArrangements;
    otherPlans: Phs398ResearchTrainingProgramPlan.otherPlans;
  };

  /** Attach up to ten PDF files in the order required by the funding opportunity and agency instructions. */
  @UI.label("Appendix")
  section5: {
    appendix: Phs398ResearchTrainingProgramPlan.appendix;
  };

  /**
   * Public reporting burden for this collection of information is estimated to average 10 hours per response, including the time for reviewing instructions, searching existing data sources, gathering and maintaining the data needed, and completing and reviewing the collection of information. An agency may not conduct or sponsor, and a person is not required to respond to, a collection of information unless it displays a currently valid OMB control number. Send comments regarding this burden estimate or any other aspect of this collection of information, including suggestions for reducing this burden, to: NIH, Project Clearance Branch, 6705 Rockledge Drive, MSC 7974, Bethesda, MD 20892-7974, ATTN: PRA (0925-0001). Do not return the completed form to this address.
   */
  @UI.label("Burden Statement")
  burdenStatement: {};
}
