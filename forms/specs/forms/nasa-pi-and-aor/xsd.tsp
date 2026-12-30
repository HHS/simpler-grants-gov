import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";
import "#mapping/transforms.tsp";
import "#xsd/global-library.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** Nasa_PIandAORSupplementalDataSheet-V1.0.xsd */
namespace XSD.NasaPIAndAORSupplementalDataSheet10;

alias grantsGovXml = Mappings.Target.grantsGovXml;
alias Transformation = Mappings.Transforms.Transformation;
alias NasaForm = Forms.NasaPIAndAOR.NasaPIAndAOR;
alias AOR = Forms.NasaPIAndAOR.NasaAuthorizedRepresentative;
alias PI = Forms.NasaPIAndAOR.NasaPrincipalInvestigator;
alias GlobLib = XSD.GlobLib;

// =============================================================================
// ROOT ELEMENT
// =============================================================================

@nsDeclarations
enum Namespaces {
  Nasa_PIandAORSupplementalDataSheet: "http://apply.grants.gov/forms/Nasa_PIandAORSupplementalDataSheet-V1.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
  codes: "http://apply.grants.gov/system/UniversalCodes-V2.0",
}

@name("Nasa_PIandAORSupplementalDataSheet")
@ns(Namespaces.Nasa_PIandAORSupplementalDataSheet)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/Nasa_PIandAORSupplementalDataSheet-V1.0.xsd")
@Mapping.for(grantsGovXml, NasaForm)
model Root {
  @Mapping.from(NasaForm.authorizedRepresentative)
  @name("AuthorizedRepresentativeName")
  authorizedRepresentativeName: AuthorizedRepresentativeName;

  @Mapping.from(NasaForm.principalInvestigator)
  @name("PrincipalInvestigatorName")
  principalInvestigatorName: PrincipalInvestigatorName;

  @attribute @name("FormVersion") formVersion: "1.0";
}

// =============================================================================
// PEOPLE
// =============================================================================

/** The AOR's name and NSPIRES username. */
@ns(Namespaces.Nasa_PIandAORSupplementalDataSheet)
model AuthorizedRepresentativeName {
  @Mapping.from(AOR.name)
  @name("AORName")
  aorName: GlobLib.HumanNameDataType;

  @Mapping.from(AOR.nspiresUsername)
  @name("UserName")
  userName?: string;
}

/** The PI's name, and whether they take part as a government or foreign employee. */
@ns(Namespaces.Nasa_PIandAORSupplementalDataSheet)
model PrincipalInvestigatorName {
  @Mapping.from(PI.name)
  @name("PDPIName")
  pdpiName: GlobLib.HumanNameDataType;

  @Mapping.from(
    Transform<Transformation.booleanToYesNo, PI.usGovernmentParticipation>
  )
  @name("USGovernmentParticipation")
  usGovernmentParticipation: string;

  @Mapping.from(PI.federalAgency)
  @name("FederalAgency")
  federalAgency?: string;

  @Mapping.from(
    Transform<Transformation.currencyFormat, PI.federalAgencyDollar>
  )
  @name("FederalAgencyDollar")
  federalAgencyDollar?: string;

  @Mapping.from(
    Transform<Transformation.booleanToYesNo, PI.internationalParticipation>
  )
  @name("InternationalParticipation")
  internationalParticipation: string;
}
