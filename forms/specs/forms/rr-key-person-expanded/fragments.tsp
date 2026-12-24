import "simpler-forms";

import "#forms/index.tsp";
import "#questions/organization/index.tsp";
import "#questions/person/index.tsp";
import "#questions/research/index.tsp";

using SimplerForms;

namespace Forms.RRKeyPersonExpanded;

// =============================================================================
// PROFILE
// =============================================================================

/** One person's profile. The PD/PI and each senior/key person share it. */
model RRExpandedKeyPersonProfile {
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
  address: Questions.People.PersonAddress;

  /** Enter the phone number. */
  @UI.label("Phone Number")
  phone: Questions.People.PersonPhoneNumber;

  /** Enter the fax number. */
  @UI.label("Fax Number")
  fax?: Questions.People.PersonFaxNumber;

  /** Enter the email address. */
  @UI.label("Email")
  email: Questions.People.PersonEmail;

  credential?: Questions.Research.Credential;
  projectRole: RRExpandedProjectRole;

  @UI.enabled(
    When<Is<
      RRExpandedKeyPersonProfile.projectRole,
      "in",
      [
        RRExpandedProjectRole.otherProfessional,
        RRExpandedProjectRole.otherSpecify
      ]
    >>
  )
  otherProjectRoleCategory?: Questions.Research.OtherProjectRoleCategory;

  degreeType?: DegreeType;
  degreeYear?: DegreeYear;
  biographicalSketch?: Questions.Research.BiographicalSketch;
  currentPendingSupport?: Questions.Research.CurrentPendingSupport;
}

// =============================================================================
// ANSWER TYPES
// =============================================================================

// `ProjectRoleDataType` in RR_KeyPersonExpanded_4_0-V4.0.xsd.
/** Select the person's role on the project. */
@UI.label("Project Role")
enum RRExpandedProjectRole {
  pdPi: "PD/PI",
  coPdPi: "Co-PD/PI",
  faculty: "Faculty",
  postDoctoral: "Post Doctoral",
  postDoctoralAssociate: "Post Doctoral Associate",
  postDoctoralScholar: "Post Doctoral Scholar",
  otherProfessional: "Other Professional",
  graduateStudent: "Graduate Student",
  undergraduateStudent: "Undergraduate Student",
  technician: "Technician",
  consultant: "Consultant",
  coInvestigator: "Co-Investigator",
  otherSpecify: "Other (Specify)",
}

/** Enter the highest academic or professional degree or other credentials (e.g., RN). */
@UI.label("Degree Type")
@minLength(1)
@maxLength(75)
scalar DegreeType extends string;

/** Enter the year the highest degree or other credential was obtained. */
@UI.label("Degree Year")
@minLength(1)
@maxLength(25)
scalar DegreeYear extends string;
