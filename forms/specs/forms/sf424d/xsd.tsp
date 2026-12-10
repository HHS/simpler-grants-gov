import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** SF424D-V1.1.xsd */
namespace XSD.SF424D11;

alias grantsGovXml = Mappings.Target.grantsGovXml;
alias SF424D = Forms.SF424D.SF424D;
alias Signer = Questions.Certifications.AssuranceSigner;

@nsDeclarations
enum Namespaces {
  SF424D: "http://apply.grants.gov/forms/SF424D-V1.1",
  glob: "http://apply.grants.gov/system/Global-V1.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
}

@name("Assurances")
@ns(Namespaces.SF424D)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/SF424D-V1.1.xsd")
@Mapping.from(grantsGovXml, SF424D)
model Root {
  @ns(Namespaces.glob)
  @name("FormVersionIdentifier")
  formVersionIdentifier: "1.1";

  @Mapping.from(grantsGovXml, SF424D.signer)
  @name("AuthorizedRepresentative")
  authorizedRepresentative?: AuthorizedRepresentative;

  @Mapping.from(grantsGovXml, SF424D.organizationName)
  @name("ApplicantOrganizationName")
  applicantOrganizationName?: string;

  @Mapping.from(grantsGovXml, Signer.dateSigned)
  @name("SubmittedDate")
  submittedDate?: plainDate;

  @attribute @name("programType") programType: "Construction";

  @attribute
  @ns(Namespaces.glob)
  @name("coreSchemaVersion")
  coreSchemaVersion: "1.1";
}

@ns(Namespaces.SF424D)
model AuthorizedRepresentative {
  @Mapping.from(grantsGovXml, Signer.signature)
  @name("RepresentativeName")
  representativeName?: string;

  @Mapping.from(grantsGovXml, Signer.title)
  @name("RepresentativeTitle")
  representativeTitle?: string;
}
