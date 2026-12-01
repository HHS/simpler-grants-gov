import "simpler-forms";

import "./form.tsp";

using SimplerForms;

namespace Forms.NasaOtherProjectInformation;

@UI.layout(NasaOtherProjectInformation)
model NasaOtherProjectInformationLayout {
  @UI.label("NASA Civil Service Personnel")
  @UI.field(NasaOtherProjectInformation.civilService)
  civilService: {
    personnelParticipate: CivilService.personnelParticipate;

    /** If Yes, provide the total NASA FTEs by Government fiscal year. */
    @UI.label("1.a. NASA effort by fiscal year")
    fiscalYearEffort: {
      @UI.label("Project year 1")
      year1: {
        fiscalYear1: CivilService.fiscalYear1;
        fullTimeEquivalents1: CivilService.fullTimeEquivalents1;
      };

      @UI.label("Project year 2")
      year2: {
        fiscalYear2: CivilService.fiscalYear2;
        fullTimeEquivalents2: CivilService.fullTimeEquivalents2;
      };

      @UI.label("Project year 3")
      year3: {
        fiscalYear3: CivilService.fiscalYear3;
        fullTimeEquivalents3: CivilService.fullTimeEquivalents3;
      };

      @UI.label("Project year 4")
      year4: {
        fiscalYear4: CivilService.fiscalYear4;
        fullTimeEquivalents4: CivilService.fullTimeEquivalents4;
      };

      @UI.label("Project year 5")
      year5: {
        fiscalYear5: CivilService.fiscalYear5;
        fullTimeEquivalents5: CivilService.fullTimeEquivalents5;
      };

      @UI.label("Project year 6")
      year6: {
        fiscalYear6: CivilService.fiscalYear6;
        fullTimeEquivalents6: CivilService.fullTimeEquivalents6;
      };
    };
  };

  @UI.label("Historic Impact")
  @UI.field(NasaOtherProjectInformation.historicImpact)
  historicImpact: {
    couldAffectHistoricSitesOrObjects: HistoricImpact.couldAffectHistoricSitesOrObjects;
    explanation: HistoricImpact.explanation;
  };

  @UI.label("International Participation")
  @UI.field(NasaOtherProjectInformation.internationalParticipation)
  internationalParticipation: {
    hasInternationalParticipation: InternationalParticipation.hasInternationalParticipation;

    /** If the project involves international participation, select at least one. */
    @UI.label("3.a. If Yes, select all that apply")
    participationRoles: {
      principalInvestigator: InternationalParticipation.principalInvestigator;
      coInvestigator: InternationalParticipation.coInvestigator;
      collaborator: InternationalParticipation.collaborator;
      equipment: InternationalParticipation.equipment;
      facility: InternationalParticipation.facility;
    };

    explanation: InternationalParticipation.explanation;
  };

  @UI.label("Attachments")
  attachments: {
    programSpecificData: NasaOtherProjectInformation.programSpecificData;
    appendices: NasaOtherProjectInformation.appendices;
    endorsementLetters: NasaOtherProjectInformation.endorsementLetters;
    irbAndAcucLetters: NasaOtherProjectInformation.irbAndAcucLetters;
  };
}
