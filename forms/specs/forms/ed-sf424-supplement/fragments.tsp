import "simpler-forms";

import "#forms/index.tsp";
import "#questions/person/index.tsp";
import "#questions/types/address.tsp";
import "#questions/types/attachment.tsp";
import "#questions/types/yes-no.tsp";

using SimplerForms;

namespace Forms.EDSF424Supplement;

// =============================================================================
// PROJECT DIRECTOR
// =============================================================================

model EDContacts {
  projectDirector: EDProjectDirector;
}

// The keys SF-424 Short's project director uses, plus the level of effort and an alternate
// email. ED asks no title.
model EDProjectDirector {
  /** Enter the Project Director's name. First and last name are required. */
  name: Questions.People.PersonName;

  /** Enter Project Director Level of Effort (percentage of time devoted to grant). */
  @UI.label("Project Director Level of Effort (percentage of time devoted to grant)")
  @minValue(0)
  @maxValue(100)
  levelOfEffort: int32;

  /** Enter the Project Director's office address. A US ZIP code needs all nine digits. */
  address: Questions.Types.AddressZipPlusFour;

  /** Project Director phone number, including area code. */
  @UI.label("Phone Number (give area code)")
  phone: Questions.People.PersonPhoneNumber;

  /** Project Director fax number, including area code. */
  @UI.label("Fax Number (give area code)")
  fax?: Questions.People.PersonFaxNumber;

  /** Project Director email address. */
  @UI.label("Email Address")
  email: Questions.People.PersonEmail;

  /** Project Director alternate email address. */
  @UI.label("Alternate Email Address")
  alternateEmail?: Questions.People.PersonEmail;
}

// =============================================================================
// ENTITY IDENTIFIERS
// =============================================================================

model EDIdentifiers {
  /** Enter OPE ID information as appropriate. */
  @UI.label("OPE ID(s) (if applicable)")
  @minLength(1)
  @maxLength(255)
  opeId?: string;

  /** Enter NCES School ID information as appropriate. */
  @UI.label("NCES School ID(s) (if applicable)")
  @minLength(1)
  @maxLength(255)
  schoolId?: string;

  /** NCES LEA/School District ID information as appropriate. */
  @UI.label("NCES LEA/School District ID(s) (if applicable)")
  @minLength(1)
  @maxLength(255)
  districtId?: string;
}

// =============================================================================
// GENERAL EDUCATION PROVISIONS ACT SECTION 427 ASSURANCE
// =============================================================================

model EDGepaAssurance {
  /** I assure that the proposed project complies with the requirements in section 427 of the General Education Provisions Act (20 U.S.C. 1228a). Check to select. */
  @UI.label("I assure that the proposed project complies with the requirements in section 427 of the General Education Provisions Act (20 U.S.C. 1228a). Compliance can be found on the following page(s) of the application")
  @UI.widget(Rendering.Widget.Checkbox)
  assured: true;

  /** Please list the page numbers of the application where the compliance can be found. */
  @UI.label("Page Number(s)")
  @minLength(1)
  @maxLength(255)
  pageNumbers: string;
}

// =============================================================================
// NEW POTENTIAL GRANTEE
// =============================================================================

model EDNewPotentialGrantee {
  // Ask N/A as a third answer to 3a, so 3a is required unless N/A is chosen, as the DAT says.
  /** Check "Yes" if you meet the definition for new potential grantees specified in the program competition’s NIA and included on the attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424." By checking "Yes" the applicant certifies that it meets the new potential grantee requirements. Check "No" if you do not meet the definition for new potential grantees specified in the program competition’s NIA and included on the attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424." */
  @UI.label("a. Are you a new potential grantee as defined in the program competition’s NIA?")
  @UI.widget(Rendering.Widget.Radio)
  answer: EDNewPotentialGranteeAnswer;
}

enum EDNewPotentialGranteeAnswer {
  yes: "Yes",
  no: "No",
  notApplicable: "N/A. This item is not applicable because the program competition’s notice inviting applications (NIA) does not include a definition “New Potential Grantee.” This item is not applicable when the program competition’s NIA does not include the definition.",
}

// =============================================================================
// HUMAN SUBJECTS RESEARCH
// =============================================================================

// The keys R&R's human subjects answers use, with ED's narrative attachment.
model EDHumanSubjects {
  /** Check "Yes" if research activities involving human subjects are planned at any time during the proposed project period, either at the applicant organization or at any other performance site or collaborating institution. Check "Yes" even if the research is exempt from the regulations for the protection of human subjects. (See I.B. "Exemptions" in attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424 Application for Federal Assistance Form.") Check "No" if research activities involving human subjects are not planned at any time during the proposed project period. The remaining parts of this item are then not applicable. */
  @UI.label("a. Are any research activities involving human subjects planned at any time during the proposed Project Period?")
  involved: Questions.Types.YesNo;

  /** Check "Yes" if all the research activities proposed are designated to be exempt from the regulations. Check the exemption number(s) corresponding to one or more of the eight exemption categories (Regulation revised in 2018 and became effective in 2019) listed in I.B. "Exemptions." In addition, follow the instructions in II.A. "Exempt Research Narrative" in the attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424 Application for Federal Assistance." Attach this narrative below. Check "No" if some or all of the planned research activities are covered (not exempt). In addition, follow the instructions in II.B. "Nonexempt Research Narrative" in the attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424 Application for Federal Assistance." Attach this narrative below. */
  @UI.visible(When<Is<EDHumanSubjects.involved, "eq", true>>)
  @Validation.required(When<Is<EDHumanSubjects.involved, "eq", true>>)
  @UI.label("b. Are ALL the research activities proposed designated to be exempt from the regulations?")
  exempt?: Questions.Types.YesNo;

  // R&R asks the exemption numbers as one list. ED's XSD has a Y/N element for each
  // number, and a mapping can't write one element for each value in a list, so the form
  // asks eight checkboxes.
  @UI.visible(
    When<And<[
      Is<EDHumanSubjects.involved, "eq", true>,
      Is<EDHumanSubjects.exempt, "eq", true>
    ]>>
  )
  @UI.label("Provide Exemption(s) #(s)")
  exemptions?: EDExemptions;

  /** If the applicant has an approved Federal Wide (FWA) on file with the Office for Human Research Protections (OHRP), U.S. Department of Health and Human Services, that covers the specific activity, insert the number in the space provided. (A list of current FWAs is available at: http://ohrp.cit.nih.gov/search/search.aspx?styp=bsc.) If the applicant does not have an approved assurance on file with OHRP, enter "None." In this case, the applicant, by signature on the SF-424, is declaring that it will comply with 34 CFR part 97 and proceed to obtain the human subjects assurance upon request by the designated ED official. If the application is recommended/selected for funding, the designated ED official will request that the applicant obtain the assurance within 30 days after the specific formal request. */
  @UI.visible(
    When<And<[
      Is<EDHumanSubjects.involved, "eq", true>,
      Not<Is<EDHumanSubjects.exempt, "eq", true>>
    ]>>
  )
  @UI.label("Provide Federal Wide Assurance #(s), if available")
  @minLength(1)
  @maxLength(255)
  assuranceNumber?: string;

  /** If applicable, please attach your "Exempt Research" or "Nonexempt Research" narrative to your submission of the U.S. Department of Education Supplemental Information for the SF-424 form as instructed in item II, “Instructions for Exempt and Nonexempt Human Subjects Research Narratives” in the attached page entitled “Definitions for U.S. Department of Education Supplemental Information for the SF-424 Application for Federal Assistance.” */
  @UI.visible(When<Is<EDHumanSubjects.involved, "eq", true>>)
  @UI.label("c. If applicable, please attach your \"Exempt Research\" or \"Nonexempt Research\" narrative to this form as indicated in the definitions page in the attached instructions.")
  narrative?: Questions.Types.Attachment;
}

model EDExemptions {
  /** Check the exemption number(s) corresponding to one or more of the eight exemption categories (Regulation revised in 2018 and became effective in 2019) listed in I.B. "Exemptions." In addition, follow the instructions in II.A. "Exempt Research Narrative" in the attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424 Application for Federal Assistance." Attach this narrative below. */
  @UI.label("1")
  @UI.widget(Rendering.Widget.Checkbox)
  exemption1?: boolean;

  /** Check the exemption number(s) corresponding to one or more of the eight exemption categories (Regulation revised in 2018 and became effective in 2019) listed in I.B. "Exemptions." In addition, follow the instructions in II.A. "Exempt Research Narrative" in the attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424 Application for Federal Assistance." Attach this narrative below. */
  @UI.label("2")
  @UI.widget(Rendering.Widget.Checkbox)
  exemption2?: boolean;

  /** Check the exemption number(s) corresponding to one or more of the eight exemption categories (Regulation revised in 2018 and became effective in 2019) listed in I.B. "Exemptions." In addition, follow the instructions in II.A. "Exempt Research Narrative" in the attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424 Application for Federal Assistance." Attach this narrative below. */
  @UI.label("3")
  @UI.widget(Rendering.Widget.Checkbox)
  exemption3?: boolean;

  /** Check the exemption number(s) corresponding to one or more of the eight exemption categories (Regulation revised in 2018 and became effective in 2019) listed in I.B. "Exemptions." In addition, follow the instructions in II.A. "Exempt Research Narrative" in the attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424 Application for Federal Assistance." Attach this narrative below. */
  @UI.label("4")
  @UI.widget(Rendering.Widget.Checkbox)
  exemption4?: boolean;

  /** Check the exemption number(s) corresponding to one or more of the eight exemption categories (Regulation revised in 2018 and became effective in 2019) listed in I.B. "Exemptions." In addition, follow the instructions in II.A. "Exempt Research Narrative" in the attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424 Application for Federal Assistance." Attach this narrative below. */
  @UI.label("5")
  @UI.widget(Rendering.Widget.Checkbox)
  exemption5?: boolean;

  /** Check the exemption number(s) corresponding to one or more of the eight exemption categories (Regulation revised in 2018 and became effective in 2019) listed in I.B. "Exemptions." In addition, follow the instructions in II.A. "Exempt Research Narrative" in the attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424 Application for Federal Assistance." Attach this narrative below. */
  @UI.label("6")
  @UI.widget(Rendering.Widget.Checkbox)
  exemption6?: boolean;

  /** Check the exemption number(s) corresponding to one or more of the eight exemption categories (Regulation revised in 2018 and became effective in 2019) listed in I.B. "Exemptions." In addition, follow the instructions in II.A. "Exempt Research Narrative" in the attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424 Application for Federal Assistance." Attach this narrative below. */
  @UI.label("7")
  @UI.widget(Rendering.Widget.Checkbox)
  exemption7?: boolean;

  /** Check the exemption number(s) corresponding to one or more of the eight exemption categories (Regulation revised in 2018 and became effective in 2019) listed in I.B. "Exemptions." In addition, follow the instructions in II.A. "Exempt Research Narrative" in the attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424 Application for Federal Assistance." Attach this narrative below. */
  @UI.label("8")
  @UI.widget(Rendering.Widget.Checkbox)
  exemption8?: boolean;
}

// =============================================================================
// BUILD AMERICA, BUY AMERICA ACT
// =============================================================================

model EDBabaa {
  @UI.label("If the competition Notice Inviting Applications (NIA) in section III. 4. “Other” states that the program under which this application is submitted is subject to the Build America, Buy America Act (Pub. L. 117-58) (BABAA) domestic sourcing requirements, complete the following")
  @UI.widget(Rendering.Widget.Radio)
  applicability?: EDBabaaApplicability;

  /** Check to select. */
  @UI.visible(
    When<Is<EDBabaa.applicability, "eq", EDBabaaApplicability.subject>>
  )
  @UI.label("Construction")
  @UI.widget(Rendering.Widget.Checkbox)
  construction?: boolean;

  /** Check to select. */
  @UI.visible(
    When<Is<EDBabaa.applicability, "eq", EDBabaaApplicability.subject>>
  )
  @UI.label("Remodeling")
  @UI.widget(Rendering.Widget.Checkbox)
  remodeling?: boolean;

  /** Check to select. */
  @UI.visible(
    When<Is<EDBabaa.applicability, "eq", EDBabaaApplicability.subject>>
  )
  @UI.label("Broadband Infrastructure")
  @UI.widget(Rendering.Widget.Checkbox)
  broadbandInfrastructure?: boolean;

  /** If this application IS subject to the BABAA domestic sourcing requirements, please list the page numbers from within the application narrative where the proposed infrastructure project or activities are described. */
  @UI.visible(
    When<Is<EDBabaa.applicability, "eq", EDBabaaApplicability.subject>>
  )
  @UI.label("If this application IS subject to the BABAA domestic sourcing requirements, please list the page numbers from within the application narrative where the proposed infrastructure project or activities are described")
  @minLength(1)
  @maxLength(255)
  pageNumbers?: string;
}

// The DAT's two radio options, which the XSD writes as SubjecttoBABAA "N: No" and "Y: Yes".
enum EDBabaaApplicability {
  notSubject: "This application does not include any infrastructure projects or activities and therefore IS NOT subject the BABAA domestic sourcing requirements.",
  subject: "This application IS subject to the BABAA domestic sourcing requirements, because the proposed grant project described in this application includes the following infrastructure projects or activities:",
}
