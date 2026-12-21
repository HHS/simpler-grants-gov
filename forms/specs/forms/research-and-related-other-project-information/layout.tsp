import "simpler-forms";

import "./form.tsp";

using SimplerForms;

namespace Forms.ResearchAndRelatedOtherProjectInformation;

@UI.layout(ResearchAndRelatedOtherProjectInformation)
model ResearchAndRelatedOtherProjectInformationLayout {
  @UI.label("Human and animal oversight")
  oversight: {
    @UI.label("Human subjects")
    @UI.field(Form.humanSubjects)
    humanSubjects: {
      involved: HumanSubjects.involved;

      @UI.label("1.a. If YES to Human Subjects")
      @UI.visibleWhen(HumanSubjects.involved, true)
      humanSubjectsDetails: {
        exempt: HumanSubjects.exempt;
        exemptionNumbers: HumanSubjects.exemptionNumbers;

        @UI.label("")
        @UI.visibleWhen(HumanSubjects.exempt, false)
        irb: {
          irbPending: HumanSubjects.irbPending;
          irbApprovalDate: HumanSubjects.irbApprovalDate;
        };

        assuranceNumber: HumanSubjects.assuranceNumber;
      };
    };

    @UI.label("Vertebrate animals")
    @UI.field(Form.vertebrateAnimals)
    vertebrateAnimals: {
      used: AnimalUse.used;

      @UI.label("2.a. If YES to Vertebrate Animals")
      @UI.visibleWhen(AnimalUse.used, true)
      animalUseDetails: {
        iacucPending: AnimalUse.iacucPending;
        iacucApprovalDate: AnimalUse.iacucApprovalDate;
        assuranceNumber: AnimalUse.assuranceNumber;
      };
    };
  };

  @UI.label("Other project circumstances")
  circumstances: {
    proprietaryInformationIncluded: Form.proprietaryInformationIncluded;

    @UI.label("Environmental impact")
    @UI.field(Form.environmentalImpact)
    environmentalImpact: {
      answer: EnvironmentalImpact.answer;

      @UI.label("")
      @UI.visibleWhen(EnvironmentalImpact.answer, true)
      environmentalImpactDetails: {
        explanation: EnvironmentalImpact.explanation;

        @UI.flatten
        assessmentOrExemption: EnvironmentalImpact.assessmentOrExemption;
      };
    };

    @UI.label("Historic performance site")
    historicSite: Form.historicSite;

    @UI.label("International activities")
    internationalActivities: Form.internationalActivities;
  };

  /** Project Summary/Abstract and Project Narrative are required unless the cover submission type is Pre-application. You may attach up to 100 other files. */
  @UI.label("Project documents")
  documents: {
    projectSummaryAbstract: Form.projectSummaryAbstract;
    projectNarrative: Form.projectNarrative;
    bibliographyReferencesCited: Form.bibliographyReferencesCited;
    facilitiesOtherResources: Form.facilitiesOtherResources;
    equipment: Form.equipment;
    otherAttachments: Form.otherAttachments;
  };
}
