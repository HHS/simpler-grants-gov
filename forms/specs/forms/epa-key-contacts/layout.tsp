import "simpler-forms";

import "./form.tsp";

using SimplerForms;

namespace Forms.EPAKeyContacts;

// =============================================================================
// FORM LAYOUT
// =============================================================================

// The paper form's layout: one section per role, in official order.
@UI.layout(EPAKeyContacts)
model EPAKeyContactsLayout {
  @UI.label("Authorized Representative")
  @UI.field(EPAKeyContacts.authorizedRepresentative)
  authorizedRepresentative: EPAContactLayout;

  @UI.label("Payee")
  @UI.field(EPAKeyContacts.payee)
  payee: EPAContactLayout;

  @UI.label("Administrative Contact")
  @UI.field(EPAKeyContacts.administrativeContact)
  administrativeContact: EPAContactLayout;

  @UI.label("Project Manager")
  @UI.field(EPAKeyContacts.projectManager)
  projectManager: EPAContactLayout;

  /**
   * This collection of information is approved by OMB under the Paperwork Reduction Act, 44 U.S.C. 3501 et seq. (OMB Control No. 2030-0020). Responses to this collection of information are required to obtain an assistance agreement (40 CFR Part 30, 40 CFR Part 31, and 40 CFR Part 33 for awards made prior to December 26, 2014, and 2 CFR 200, 2 CFR 1500, and 40 CFR Part 33 for awards made after December 26, 2014). An agency may not conduct or sponsor, and a person is not required to respond to, a collection of information unless it displays a currently valid OMB control number. The public reporting and recordkeeping burden for this collection of information is estimated to be 0.5 hours per response. Send comments on the Agency’s need for this information, the accuracy of the provided burden estimates and any suggested methods for minimizing respondent burden to the Regulatory Support Division Director, U.S. Environmental Protection Agency (2821T), 1200 Pennsylvania Ave., NW, Washington, D.C. 20460. Include the OMB control number in any correspondence. Do not send the completed form to this address.
   */
  @UI.label("Burden Statement")
  burdenStatement: {};
}

// =============================================================================
// CONTACT LAYOUT
// =============================================================================

/**
 * One EPA contact, without County or Province, which `globLib:ContactPersonDataTypeV3`
 * permits but neither the official PDF nor the existing SGG form asks. Relative to
 * `EPAContact`, so one model serves every role.
 */
model EPAContactLayout {
  @UI.flatten name: Forms.EPAKeyContacts.EPAContact.name;
  title: Forms.EPAKeyContacts.EPAContact.title;

  @UI.flatten
  @UI.field(Forms.EPAKeyContacts.EPAContact.address)
  address: EPAAddressLayout;

  phone: Forms.EPAKeyContacts.EPAContact.phone;
  fax: Forms.EPAKeyContacts.EPAContact.fax;
  email: Forms.EPAKeyContacts.EPAContact.email;
}

/** An EPA contact's address, which asks for Zip / Postal Code before Country, as the PDF does. */
model EPAAddressLayout {
  street1: Questions.People.PersonAddress.street1;
  street2: Questions.People.PersonAddress.street2;
  city: Questions.People.PersonAddress.city;
  @UI.omit county: Questions.People.PersonAddress.county;
  state: Questions.People.PersonAddress.state;
  @UI.omit province: Questions.People.PersonAddress.province;
  zipCode: Questions.People.PersonAddress.zipCode;
  country: Questions.People.PersonAddress.country;
}
