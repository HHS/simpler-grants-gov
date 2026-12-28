import "simpler-forms";

import "./form.tsp";

using SimplerForms;
using CommonModel;

namespace Forms.NSFKeyPersonExpanded;

alias PDPIHelp = PrefillHelp.Locked.ProjectDirector;

// =============================================================================
// FORM LAYOUT
// =============================================================================

// The paper form's sections: the PD/PI, the other senior/key persons, then the attachments
// for anyone the form has no room for.
@UI.layout(NSFKeyPersonExpanded)
model NSFKeyPersonExpandedLayout {
  /** Enter the profile of the Project Director/Principal Investigator (PD/PI). */
  @UI.label("PD/PI Profile")
  @UI.field(NSFKeyPersonExpanded.principalInvestigator)
  principalInvestigator: NSFPrincipalInvestigatorProfileLayout;

  /** Enter a profile for each senior/key person on the project, up to 99. */
  @UI.label("Senior/Key Person Profiles")
  @UI.field(NSFKeyPersonExpanded.seniorKeyPersons)
  seniorKeyPersons: NSFSeniorKeyPersonProfileLayout;

  /** If the project has more than 99 senior/key persons, attach the rest of their profiles and supporting documents, each kind in a single file. */
  @UI.label("Additional Profiles and Attachments")
  additional: {
    additionalProfiles: NSFKeyPersonExpanded.additionalProfiles;
    additionalBiographicalSketches: NSFKeyPersonExpanded.additionalBiographicalSketches;
    additionalCurrentPendingSupport: NSFKeyPersonExpanded.additionalCurrentPendingSupport;
    additionalCollaborators: NSFKeyPersonExpanded.additionalCollaborators;
    additionalSynergisticActivities: NSFKeyPersonExpanded.additionalSynergisticActivities;
  };
}

// =============================================================================
// PROFILE LAYOUTS
// =============================================================================

/** A senior/key person's profile. */
model NSFSeniorKeyPersonProfileLayout {
  @UI.flatten name: NSFSeniorKeyPersonProfile.name;
  title: NSFSeniorKeyPersonProfile.title;
  organizationUei: NSFSeniorKeyPersonProfile.organizationUei;
  department: NSFSeniorKeyPersonProfile.department;
  division: NSFSeniorKeyPersonProfile.division;
  projectRole: NSFSeniorKeyPersonProfile.projectRole;
  @UI.flatten address: NSFSeniorKeyPersonProfile.address;
  phone: NSFSeniorKeyPersonProfile.phone;
  fax: NSFSeniorKeyPersonProfile.fax;
  email: NSFSeniorKeyPersonProfile.email;
  nsfId: NSFSeniorKeyPersonProfile.nsfId;
  biographicalSketch: NSFSeniorKeyPersonProfile.biographicalSketch;
  currentPendingSupport: NSFSeniorKeyPersonProfile.currentPendingSupport;
  collaborators: NSFSeniorKeyPersonProfile.collaborators;
  synergisticActivities: NSFSeniorKeyPersonProfile.synergisticActivities;
}

/** The PD/PI's profile, with prefill help on the answers that the form copies from the cover sheet. */
model NSFPrincipalInvestigatorProfileLayout {
  @UI.flatten
  @UI.field(NSFPrincipalInvestigatorProfile.name)
  name: PrefillHelp.Locked.ProjectDirectorNameLayout;

  @doc(PDPIHelp.title)
  title: NSFPrincipalInvestigatorProfile.title;

  @doc(PDPIHelp.organizationName)
  organizationName: NSFPrincipalInvestigatorProfile.organizationName;

  @doc(PDPIHelp.department)
  department: NSFPrincipalInvestigatorProfile.department;

  @doc(PDPIHelp.division)
  division: NSFPrincipalInvestigatorProfile.division;

  projectRole: NSFPrincipalInvestigatorProfile.projectRole;

  @UI.flatten
  @UI.field(NSFPrincipalInvestigatorProfile.address)
  address: NSFPDPIAddressLayout;

  @doc(PDPIHelp.phone)
  phone: NSFPrincipalInvestigatorProfile.phone;

  @doc(PDPIHelp.fax)
  fax: NSFPrincipalInvestigatorProfile.fax;

  @doc(PDPIHelp.email)
  email: NSFPrincipalInvestigatorProfile.email;

  nsfId: NSFPrincipalInvestigatorProfile.nsfId;
  biographicalSketch: NSFPrincipalInvestigatorProfile.biographicalSketch;
  currentPendingSupport: NSFPrincipalInvestigatorProfile.currentPendingSupport;
  collaborators: NSFPrincipalInvestigatorProfile.collaborators;
  synergisticActivities: NSFPrincipalInvestigatorProfile.synergisticActivities;
}

/** The PD/PI's address. */
model NSFPDPIAddressLayout {
  @doc(PDPIHelp.street1)
  street1: Questions.Types.AddressZipPlusFour.street1;

  @doc(PDPIHelp.street2)
  street2: Questions.Types.AddressZipPlusFour.street2;

  @doc(PDPIHelp.city)
  city: Questions.Types.AddressZipPlusFour.city;

  @doc(PDPIHelp.county)
  county: Questions.Types.AddressZipPlusFour.county;

  @doc(PDPIHelp.state)
  state: Questions.Types.AddressZipPlusFour.state;

  @doc(PDPIHelp.province)
  province: Questions.Types.AddressZipPlusFour.province;

  @doc(PDPIHelp.country)
  country: Questions.Types.AddressZipPlusFour.country;

  @doc(PDPIHelp.zipCode)
  zipCode: Questions.Types.AddressZipPlusFour.zipCode;
}
