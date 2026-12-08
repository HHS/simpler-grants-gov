import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** SF424B-V1.1.xsd */
namespace XSD.SF424B11;

alias grantsGovXml = Mappings.Target.grantsGovXml;
alias SF424B = Forms.SF424B.SF424B;
alias Signer = Questions.Certifications.AssuranceSigner;

@nsDeclarations
enum Namespaces {
  SF424B: "http://apply.grants.gov/forms/SF424B-V1.1",
  glob: "http://apply.grants.gov/system/Global-V1.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
}

@name("Assurances")
@ns(Namespaces.SF424B)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/SF424B-V1.1.xsd")
@Mapping.from(grantsGovXml, SF424B)
model Root {
  @ns(Namespaces.glob)
  @name("FormVersionIdentifier")
  formVersionIdentifier: "1.1";

  @Mapping.from(grantsGovXml, SF424B.signer)
  @name("AuthorizedRepresentative")
  authorizedRepresentative?: AuthorizedRepresentative;

  @Mapping.from(grantsGovXml, SF424B.organizationName)
  @name("ApplicantOrganizationName")
  applicantOrganizationName?: string;

  @Mapping.from(grantsGovXml, Signer.dateSigned)
  @name("SubmittedDate")
  submittedDate?: plainDate;

  @attribute @name("programType") programType: "Non-Construction";

  @attribute
  @ns(Namespaces.glob)
  @name("coreSchemaVersion")
  coreSchemaVersion: "1.1";
}

@ns(Namespaces.SF424B)
model AuthorizedRepresentative {
  @Mapping.from(grantsGovXml, Signer.signature)
  @name("RepresentativeName")
  representativeName?: string;

  @Mapping.from(grantsGovXml, Signer.title)
  @name("RepresentativeTitle")
  representativeTitle?: string;
}
