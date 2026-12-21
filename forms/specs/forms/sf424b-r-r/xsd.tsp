import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** RRSF424_SF424B-V1.1.xsd */
namespace XSD.RRSF424SF424B11;

alias grantsGovXml = Mappings.Target.grantsGovXml;
alias SF424BRR = Forms.SF424BRR.SF424BRR;
alias Signer = Questions.Certifications.AssuranceSigner;

@nsDeclarations
enum Namespaces {
  RRSF424_SF424B: "http://apply.grants.gov/forms/RRSF424_SF424B-V1.1",
  glob: "http://apply.grants.gov/system/Global-V1.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
}

@name("Assurances")
@ns(Namespaces.RRSF424_SF424B)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/RRSF424_SF424B-V1.1.xsd")
@Mapping.from(grantsGovXml, SF424BRR)
model Root {
  @ns(Namespaces.glob)
  @name("FormVersionIdentifier")
  formVersionIdentifier: "1.1";

  @Mapping.from(grantsGovXml, SF424BRR.signer)
  @name("AuthorizedRepresentative")
  authorizedRepresentative?: AuthorizedRepresentative;

  @Mapping.from(grantsGovXml, SF424BRR.organizationName)
  @name("ApplicantOrganizationName")
  applicantOrganizationName?: string;

  @Mapping.from(grantsGovXml, Signer.dateSigned)
  @name("SubmittedDate")
  submittedDate?: plainDate;

  @attribute @name("programType") programType: "Non-Construction";
  @attribute @name("FormVersion") formVersion: "1.1";
}

@ns(Namespaces.RRSF424_SF424B)
model AuthorizedRepresentative {
  @Mapping.from(grantsGovXml, Signer.signature)
  @name("RepresentativeName")
  representativeName?: string;

  @Mapping.from(grantsGovXml, Signer.title)
  @name("RepresentativeTitle")
  representativeTitle?: string;
}
