import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** Mandatory_SF424D-V1.1.xsd */
namespace XSD.MandatorySF424D11;

alias grantsGovXml = Mappings.Target.grantsGovXml;
alias SF424DMandatory = Forms.SF424DMandatory.SF424DMandatory;
alias Signer = Questions.Certifications.AssuranceSigner;

@nsDeclarations
enum Namespaces {
  Mandatory_SF424D: "http://apply.grants.gov/forms/Mandatory_SF424D-V1.1",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
}

@name("Assurances")
@ns(Namespaces.Mandatory_SF424D)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/Mandatory_SF424D-V1.1.xsd")
@Mapping.from(grantsGovXml, SF424DMandatory)
model Root {
  @Mapping.from(grantsGovXml, SF424DMandatory.signer)
  @name("AuthorizedRepresentative")
  authorizedRepresentative?: AuthorizedRepresentative;

  @Mapping.from(grantsGovXml, SF424DMandatory.organizationName)
  @name("ApplicantOrganizationName")
  applicantOrganizationName?: string;

  @Mapping.from(grantsGovXml, Signer.dateSigned)
  @name("SubmittedDate")
  submittedDate?: plainDate;

  @attribute @name("programType") programType: "Construction";
  @attribute @name("FormVersion") formVersion: "1.1";
}

@ns(Namespaces.Mandatory_SF424D)
model AuthorizedRepresentative {
  @Mapping.from(grantsGovXml, Signer.signature)
  @name("RepresentativeName")
  representativeName?: string;

  @Mapping.from(grantsGovXml, Signer.title)
  @name("RepresentativeTitle")
  representativeTitle?: string;
}
