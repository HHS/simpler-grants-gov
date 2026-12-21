import "simpler-forms";

import "#forms/index.tsp";
import "#questions/organization/index.tsp";
import "#questions/person/index.tsp";
import "#questions/research/index.tsp";

using SimplerForms;

namespace Forms.NSFKeyPersonExpanded;

// =============================================================================
// PROFILES
// =============================================================================

/** The PD/PI's profile, which names the organization. */
model NSFPrincipalInvestigatorProfile {
  /** Enter the person's name. First and last name are required. */
  @UI.label("Name")
  name: Questions.People.PersonName;

  /** Enter the position title. */
  @UI.label("Title")
  title?: Questions.People.PersonTitle;

  department?: Questions.Organizations.OrgDepartment;
  organizationName?: Questions.Organizations.OrgName;
  division?: Questions.Organizations.OrgDivision;

  /** Enter the person's complete address. */
  @UI.label("Address")
  address: Questions.Types.AddressZipPlusFour;

  /** Enter the phone number. */
  @UI.label("Phone Number")
  phone: Questions.People.PersonPhoneNumber;

  /** Enter the fax number. */
  @UI.label("Fax Number")
  fax?: Questions.People.PersonFaxNumber;

  /** Enter the email address. */
  @UI.label("Email")
  email: Questions.People.PersonEmail;

  projectRole: NSFProjectRole;
  nsfId?: NSFID;
  biographicalSketch: Questions.Research.BiographicalSketch;
  currentPendingSupport: Questions.Research.CurrentPendingSupport;
  collaborators: Questions.Research.Collaborators;
  synergisticActivities: Questions.Research.SynergisticActivities;
}

/** A senior/key person's profile, which gives the organization's UEI instead of its name. */
model NSFSeniorKeyPersonProfile {
  /** Enter the person's name. First and last name are required. */
  @UI.label("Name")
  name: Questions.People.PersonName;

  /** Enter the position title. */
  @UI.label("Title")
  title?: Questions.People.PersonTitle;

  department?: Questions.Organizations.OrgDepartment;
  organizationUei?: Questions.Organizations.OrgUei;
  division?: Questions.Organizations.OrgDivision;

  /** Enter the person's complete address. */
  @UI.label("Address")
  address: Questions.Types.AddressZipPlusFour;

  /** Enter the phone number. */
  @UI.label("Phone Number")
  phone: Questions.People.PersonPhoneNumber;

  /** Enter the fax number. */
  @UI.label("Fax Number")
  fax?: Questions.People.PersonFaxNumber;

  /** Enter the email address. */
  @UI.label("Email")
  email: Questions.People.PersonEmail;

  projectRole: NSFProjectRole;
  nsfId?: NSFID;
  biographicalSketch: Questions.Research.BiographicalSketch;
  currentPendingSupport: Questions.Research.CurrentPendingSupport;
  collaborators: Questions.Research.Collaborators;
  synergisticActivities: Questions.Research.SynergisticActivities;
}

// =============================================================================
// ANSWER TYPES
// =============================================================================

// `ProjectRoleDataType` in NSF_KeyPersonExpanded_3_3-V3.3.xsd.
/** Select the person's role on the project. */
@UI.label("Project Role")
enum NSFProjectRole {
  pdPi: "PD/PI",
  coPdPi: "Co-PD/PI",
  otherSeniorPersonnel: "Other Senior Personnel",
}

/** Enter the person's NSF ID, if they have one. */
@UI.label("NSF ID")
@pattern("^[0-9A-Z]{9}$")
scalar NSFID extends string;
