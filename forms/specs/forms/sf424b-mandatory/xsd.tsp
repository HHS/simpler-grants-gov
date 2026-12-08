import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** Mandatory_SF424B-V1.1.xsd */
namespace XSD.MandatorySF424B11;

alias grantsGovXml = Mappings.Target.grantsGovXml;
alias SF424BMandatory = Forms.SF424BMandatory.SF424BMandatory;
alias Signer = Questions.Certifications.AssuranceSigner;

@nsDeclarations
enum Namespaces {
  Mandatory_SF424B: "http://apply.grants.gov/forms/Mandatory_SF424B-V1.1",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
}

@name("Assurances")
@ns(Namespaces.Mandatory_SF424B)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/Mandatory_SF424B-V1.1.xsd")
@Mapping.from(grantsGovXml, SF424BMandatory)
model Root {
  @Mapping.from(grantsGovXml, SF424BMandatory.signer)
  @name("AuthorizedRepresentative")
  authorizedRepresentative?: AuthorizedRepresentative;

  @Mapping.from(grantsGovXml, SF424BMandatory.organizationName)
  @name("ApplicantOrganizationName")
  applicantOrganizationName?: string;

  @Mapping.from(grantsGovXml, Signer.dateSigned)
  @name("SubmittedDate")
  submittedDate?: plainDate;

  @attribute @name("FormVersion") formVersion: "1.1";
  @attribute @name("programType") programType: "Non-Construction";
}

@ns(Namespaces.Mandatory_SF424B)
model AuthorizedRepresentative {
  @Mapping.from(grantsGovXml, Signer.signature)
  @name("RepresentativeName")
  representativeName?: string;

  @Mapping.from(grantsGovXml, Signer.title)
  @name("RepresentativeTitle")
  representativeTitle?: string;
}
