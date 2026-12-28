import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";
import "#xsd/global-library.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** GG_LobbyingForm-V1.1.xsd */
namespace XSD.GGLobbyingForm11;

alias grantsGovXml = Mappings.Target.grantsGovXml;
alias GrantsGovLobbying = Forms.GrantsGovLobbying.GrantsGovLobbying;
alias Signer = Questions.Certifications.Signer;
alias GlobLib = XSD.GlobLib;

@nsDeclarations
enum Namespaces {
  GG_LobbyingForm: "http://apply.grants.gov/forms/GG_LobbyingForm-V1.1",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
}

@name("LobbyingForm")
@ns(Namespaces.GG_LobbyingForm)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/GG_LobbyingForm-V1.1.xsd")
@Mapping.for(grantsGovXml, GrantsGovLobbying)
model Root {
  @Mapping.from(GrantsGovLobbying.organizationName)
  @name("ApplicantName")
  applicantName: string;

  @Mapping.from(Path<[GrantsGovLobbying.signer, Signer.name]>)
  @name("AuthorizedRepresentativeName")
  authorizedRepresentativeName: GlobLib.HumanNameDataType;

  @Mapping.from(Path<[GrantsGovLobbying.signer, Signer.title]>)
  @name("AuthorizedRepresentativeTitle")
  authorizedRepresentativeTitle: string;

  @Mapping.from(Path<[GrantsGovLobbying.signer, Signer.signature]>)
  @name("AuthorizedRepresentativeSignature")
  authorizedRepresentativeSignature: string;

  @Mapping.from(Path<[GrantsGovLobbying.signer, Signer.dateSigned]>)
  @name("SubmittedDate")
  submittedDate: plainDate;

  @attribute @name("FormVersion") formVersion: "1.1";
}
