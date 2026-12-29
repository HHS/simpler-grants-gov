import "./form.tsp";
using SimplerForms;
namespace Forms.PhsFellowship;
@UI.layout(Fellowship)
model FellowshipLayout {
  @UI.label("Answers from other forms")
  savedAnswers: {
    applicationType: Fellowship.applicationType;
  };

  @UI.label("Introduction")
  introductionSection: {
    introductionToApplication: Fellowship.introductionToApplication;
  };

  @UI.label("Candidate")
  candidateSection: {
    goals: Fellowship.goals;
  };

  @UI.label("Research Training Plan")
  researchTrainingPlanSection: {
    trainingActivities: Fellowship.trainingActivities;
    researchProjectAims: Fellowship.researchProjectAims;
    researchProjectStrategy: Fellowship.researchProjectStrategy;
    progressReportPublicationList: Fellowship.progressReportPublicationList;
    responsibleConductOfResearch: Fellowship.responsibleConductOfResearch;
  };

  @UI.label("Commitment to Candidate, Mentoring, and Training Environment")
  commitmentSection: {
    sponsorsCommitment: Fellowship.sponsorsCommitment;
    lettersOfSupport: Fellowship.lettersOfSupport;
    candidatesContribution: Fellowship.candidatesContribution;
  };

  @UI.label("Other Research Training Plan Section")
  otherResearchTrainingPlanSection: {
    /** The following item is taken from the Research & Related Other Project Information form and repeated here for your reference. Any change to this item must be made on the Research & Related Other Project Information form. */
    @UI.label("Vertebrate Animals")
    animalUse: {
      vertebrateAnimalsUsed: Fellowship.vertebrateAnimalsUsed;
    };

    areAnimalsEuthanized: Fellowship.areAnimalsEuthanized;

    @UI.label("If \"Yes\" to euthanasia")
    euthanasia: {
      avmaConsistent: Fellowship.avmaConsistent;
      euthanasiaMethodDescription: Fellowship.euthanasiaMethodDescription;
    };

    vertebrateAnimals: Fellowship.vertebrateAnimals;
  };

  @UI.label("Other Research Training Plan Information")
  otherResearchTrainingPlanInformation: {
    selectAgentResearch: Fellowship.selectAgentResearch;
    resourceSharingPlans: Fellowship.resourceSharingPlans;
    otherPlans: Fellowship.otherPlans;
    keyBiologicalAndOrChemicalResources: Fellowship.keyBiologicalAndOrChemicalResources;
  };

  @UI.label("Additional Information")
  additionalInformationSection: {
    @UI.label("17. Human Embryonic Stem Cells")
    stemCells: {
      humanStemCells: Fellowship.humanStemCells;

      /** If the project involves human embryonic stem cells, enter the numbers from the [NIH Human Embryonic Stem Cell Registry](https://grants.nih.gov/stem_cells/registry/current.htm) or indicate that the numbers are unavailable. */
      @UI.label("Stem cell registry")
      @UI.enabled(When<Is<Fellowship.humanStemCells, "eq", true>>)
      registry: {
        registryNumberUnavailable: Fellowship.registryNumberUnavailable;
        registryNumbers: Fellowship.registryNumbers;
      };
    };

    alternatePhoneNumber: Fellowship.alternatePhoneNumber;

    @UI.label("19. Degree Sought During Proposed Award")
    degree: {
      degreeType: Fellowship.degreeType;
      otherDegreeTypeText: Fellowship.otherDegreeTypeText;
      degreeDate: Fellowship.degreeDate;
    };

    fieldOfTraining: Fellowship.fieldOfTraining;
    hasNrsaSupport: Fellowship.hasNrsaSupport;
    priorSupportRecords: Fellowship.priorSupportRecords;
    concurrentSupport: Fellowship.concurrentSupport;
    concurrentSupportDescription: Fellowship.concurrentSupportDescription;

    @UI.label("23. Citizenship")
    citizenship: {
      isUsCitizenOrNational: Fellowship.isUsCitizenOrNational;
      nonUsCitizenshipStatus: Fellowship.nonUsCitizenshipStatus;

      @UI.enabled(
        When<And<[
          Is<Fellowship.isUsCitizenOrNational, "eq", false>,
          Is<
            Fellowship.nonUsCitizenshipStatus,
            "eq",
            "With a Temporary U.S. Visa"
          >
        ]>>
      )
      permanentResidentByAward: Fellowship.permanentResidentByAward;
    };

    changeOfInstitution: Fellowship.changeOfInstitution;
    formerInstitution: Fellowship.formerInstitution;
  };

  @UI.label("Budget")
  budgetSection: {
    @UI.label("All Fellowship Applicants")
    allApplicants: {
      @UI.flatten
      tuition: Fellowship.tuition;

      @UI.flatten
      childcare: Fellowship.childcare;
    };

    @UI.label("Senior Fellowship Applicants Only")
    seniorApplicants: {
      institutionalBaseSalary: Fellowship.institutionalBaseSalary;

      @UI.label("28. Stipends/Salary During First Year of Proposed Fellowship")
      stipends: {
        federalStipendRequested: Fellowship.federalStipendRequested;
        supplementationFromOtherSources: Fellowship.supplementationFromOtherSources;
      };
    };
  };

  @UI.label("Appendix")
  appendixSection: {
    @UI.label("29. Appendix")
    appendix: Fellowship.appendix;
  };

  /**
   * Public reporting burden for this collection of information is estimated to average 12.5 hours per response, including the time for reviewing instructions, searching existing data sources, gathering and maintaining the data needed, and completing and reviewing the collection of information. An agency may not conduct or sponsor, and a person is not required to respond to, a collection of information unless it displays a currently valid OMB control number. Send comments regarding this burden estimate or any other aspect of this collection of information, including suggestions for reducing this burden, to: NIH, Project Clearance Branch, 6705 Rockledge Drive, MSC 7974, Bethesda, MD 20892-7974, ATTN: PRA (0925-0001). Do not return the completed form to this address.
   */
  @UI.label("Burden Statement")
  burdenStatement: {};
}
