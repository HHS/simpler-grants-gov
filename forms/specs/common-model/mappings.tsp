import "simpler-forms";

import "#questions/person/index.tsp";
import "#questions/types/address.tsp";

using SimplerForms;

/** Mappings into the common model that each form's `common-model.tsp` can reuse. */
namespace Common;

alias PersonName = Questions.People.PersonName;
alias Address = Questions.Types.Address;

/** A person's name, with a `@Mapping.from` on each part of `Questions.People.PersonName`. */
model Name {
  @Mapping.from(PersonName.prefix)
  prefix?: string;

  @Mapping.from(PersonName.firstName)
  firstName?: string;

  @Mapping.from(PersonName.middleName)
  middleName?: string;

  @Mapping.from(PersonName.lastName)
  lastName?: string;

  @Mapping.from(PersonName.suffix)
  suffix?: string;
}

/** An address, with a `@Mapping.from` on each field of `Questions.Types.Address`. */
model MailingAddress {
  @Mapping.from(Address.street1)
  street1?: string;

  @Mapping.from(Address.street2)
  street2?: string;

  @Mapping.from(Address.city)
  city?: string;

  @Mapping.from(Address.county)
  county?: string;

  @Mapping.from(Address.state)
  state?: string;

  @Mapping.from(Address.province)
  province?: string;

  @Mapping.from(Address.country)
  country?: string;

  @Mapping.from(Address.zipCode)
  zipCode?: string;
}
