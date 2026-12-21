import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** Individual_SF424B-V1.1.xsd */
namespace XSD.IndividualSF424B11;

alias grantsGovXml = Mappings.Target.grantsGovXml;
alias SF424BIndividual = Forms.SF424BIndividual.SF424BIndividual;
alias Signer = Questions.Certifications.AssuranceSigner;

@nsDeclarations
enum Namespaces {
  Individual_SF424B: "http://apply.grants.gov/forms/Individual_SF424B-V1.1",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
}

@name("Assurances")
@ns(Namespaces.Individual_SF424B)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/Individual_SF424B-V1.1.xsd")
@Mapping.from(grantsGovXml, SF424BIndividual)
model Root {
  @Mapping.from(grantsGovXml, SF424BIndividual.signer)
  @name("AuthorizedRepresentative")
  authorizedRepresentative?: AuthorizedRepresentative;

  @Mapping.from(grantsGovXml, SF424BIndividual.organizationName)
  @name("ApplicantOrganizationName")
  applicantOrganizationName?: string;

  @Mapping.from(grantsGovXml, Signer.dateSigned)
  @name("SubmittedDate")
  submittedDate?: plainDate;

  @attribute @name("FormVersion") formVersion: "1.1";
  @attribute @name("programType") programType: "Non-Construction";
}

@ns(Namespaces.Individual_SF424B)
model AuthorizedRepresentative {
  @Mapping.from(grantsGovXml, Signer.signature)
  @name("RepresentativeName")
  representativeName?: string;

  @Mapping.from(grantsGovXml, Signer.title)
  @name("RepresentativeTitle")
  representativeTitle?: string;
}
