import "simpler-forms";

import "#questions/person/index.tsp";

using SimplerForms;

/**
 * Help text for answers that forms copy from the Application cover sheet, one text per
 * common model field, and layouts that apply it to a name or address. Use `Locked` for a
 * field that is always read-only, and `Editable` for a field that is read-only only when the
 * cover sheet has a value to copy.
 */
namespace CommonModel.PrefillHelp;

/** Help for fields that are always read-only. */
namespace Locked {
  namespace Applicant {
    const name = "Pre-populated from the Application cover sheet. The legal name of the applicant organization.";
  }

  namespace Project {
    const title = "Pre-populated from the Application cover sheet. The title of the project.";
  }

  namespace AuthorizedRepresentative {
    const prefix = "Pre-populated from the Application cover sheet. The authorized representative's prefix.";
    const firstName = "Pre-populated from the Application cover sheet. The authorized representative's first name.";
    const middleName = "Pre-populated from the Application cover sheet. The authorized representative's middle name.";
    const lastName = "Pre-populated from the Application cover sheet. The authorized representative's last name.";
    const suffix = "Pre-populated from the Application cover sheet. The authorized representative's suffix.";
  }

  namespace ProjectDirector {
    const prefix = "Pre-populated from the Application cover sheet. The PD/PI's prefix.";
    const firstName = "Pre-populated from the Application cover sheet. The PD/PI's first name.";
    const middleName = "Pre-populated from the Application cover sheet. The PD/PI's middle name.";
    const lastName = "Pre-populated from the Application cover sheet. The PD/PI's last name.";
    const suffix = "Pre-populated from the Application cover sheet. The PD/PI's suffix.";
    const title = "Pre-populated from the Application cover sheet. The PD/PI's position title.";
    const organizationName = "Pre-populated from the Application cover sheet. The name of the PD/PI's organization.";
    const department = "Pre-populated from the Application cover sheet. The PD/PI's department.";
    const division = "Pre-populated from the Application cover sheet. The PD/PI's division.";
    const street1 = "Pre-populated from the Application cover sheet. The first line of the PD/PI's street address.";
    const street2 = "Pre-populated from the Application cover sheet. The second line of the PD/PI's street address.";
    const city = "Pre-populated from the Application cover sheet. The city of the PD/PI's address.";
    const county = "Pre-populated from the Application cover sheet. The county or parish of the PD/PI's address.";
    const state = "Pre-populated from the Application cover sheet. The state of the PD/PI's address.";
    const province = "Pre-populated from the Application cover sheet. The province of the PD/PI's address.";
    const country = "Pre-populated from the Application cover sheet. The country of the PD/PI's address.";
    const zipCode = "Pre-populated from the Application cover sheet. The ZIP or postal code of the PD/PI's address.";
    const phone = "Pre-populated from the Application cover sheet. The PD/PI's phone number.";
    const fax = "Pre-populated from the Application cover sheet. The PD/PI's fax number.";
    const email = "Pre-populated from the Application cover sheet. The PD/PI's email address.";
  }

  alias Name = Questions.People.PersonName;
  alias Address = Questions.People.PersonAddress;

  /** The PD/PI's name. */
  model ProjectDirectorNameLayout {
    @doc(ProjectDirector.prefix) prefix: Name.prefix;
    @doc(ProjectDirector.firstName) firstName: Name.firstName;
    @doc(ProjectDirector.middleName) middleName: Name.middleName;
    @doc(ProjectDirector.lastName) lastName: Name.lastName;
    @doc(ProjectDirector.suffix) suffix: Name.suffix;
  }

  /** The PD/PI's address. */
  model ProjectDirectorAddressLayout {
    @doc(ProjectDirector.street1) street1: Address.street1;
    @doc(ProjectDirector.street2) street2: Address.street2;
    @doc(ProjectDirector.city) city: Address.city;
    @doc(ProjectDirector.county) county: Address.county;
    @doc(ProjectDirector.state) state: Address.state;
    @doc(ProjectDirector.province) province: Address.province;
    @doc(ProjectDirector.country) country: Address.country;
    @doc(ProjectDirector.zipCode) zipCode: Address.zipCode;
  }

  /** The authorized representative's name. */
  model AuthorizedRepresentativeNameLayout {
    @doc(AuthorizedRepresentative.prefix) prefix: Name.prefix;
    @doc(AuthorizedRepresentative.firstName) firstName: Name.firstName;
    @doc(AuthorizedRepresentative.middleName) middleName: Name.middleName;
    @doc(AuthorizedRepresentative.lastName) lastName: Name.lastName;
    @doc(AuthorizedRepresentative.suffix) suffix: Name.suffix;
  }
}

/** Help for fields that are read-only only when the cover sheet has a value to copy. */
namespace Editable {
  namespace Applicant {
    const name = "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the applicant's legal name.";
    const type = "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, select the type of applicant.";
  }

  namespace AuthorizedRepresentative {
    const prefix = "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the prefix.";
    const firstName = "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the first name.";
    const middleName = "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the middle name.";
    const lastName = "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the last name.";
    const suffix = "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the suffix.";
    const title = "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the position title.";
  }

  alias Name = Questions.People.PersonName;

  /** The name of the authorized representative who signs the form. */
  model SignerNameLayout {
    @doc(AuthorizedRepresentative.prefix) prefix: Name.prefix;
    @doc(AuthorizedRepresentative.firstName) firstName: Name.firstName;
    @doc(AuthorizedRepresentative.middleName) middleName: Name.middleName;
    @doc(AuthorizedRepresentative.lastName) lastName: Name.lastName;
    @doc(AuthorizedRepresentative.suffix) suffix: Name.suffix;
  }
}
