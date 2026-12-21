import "simpler-forms";

import "./form.tsp";

using SimplerForms;

namespace Forms.NasaPIAndAOR;

// =============================================================================
// FORM LAYOUT
// =============================================================================

// The paper form's sections: the AOR, then the PI.
@UI.layout(NasaPIAndAOR)
model NasaPIAndAORLayout {
  @UI.label("Authorized Representative Name")
  @UI.field(NasaPIAndAOR.authorizedRepresentative)
  authorizedRepresentative: {
    @UI.flatten
    @UI.field(NasaAuthorizedRepresentative.name)
    name: CommonModel.PrefillHelp.Locked.AuthorizedRepresentativeNameLayout;

    nspiresUsername: NasaAuthorizedRepresentative.nspiresUsername;
  };

  @UI.label("Principal Investigator Name")
  @UI.field(NasaPIAndAOR.principalInvestigator)
  principalInvestigator: {
    @UI.flatten
    @UI.field(NasaPrincipalInvestigator.name)
    name: CommonModel.PrefillHelp.Locked.ProjectDirectorNameLayout;

    usGovernmentParticipation: NasaPrincipalInvestigator.usGovernmentParticipation;
    federalAgency: NasaPrincipalInvestigator.federalAgency;
    federalAgencyDollar: NasaPrincipalInvestigator.federalAgencyDollar;
    internationalParticipation: NasaPrincipalInvestigator.internationalParticipation;
  };
}
