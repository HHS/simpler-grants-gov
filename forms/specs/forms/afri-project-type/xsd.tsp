import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** AFRI_Project_Type_2_0-V2.0.xsd */
namespace XSD.AFRIProjectType20;

alias xml = Mappings.Target.grantsGovXml;
alias F = Forms.AFRIProjectType;

@nsDeclarations
enum Namespaces {
  AFRI_Project_Type_2_0: "http://apply.grants.gov/forms/AFRI_Project_Type_2_0-V2.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
  codes: "http://apply.grants.gov/system/UniversalCodes-V2.0",
}

@Mapping.for(xml, F.AFRIProjectType)
@name("AFRI_Project_Type_2_0")
@ns(Namespaces.AFRI_Project_Type_2_0)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/AFRI_Project_Type_2_0-V2.0.xsd")
model Root {
  @Mapping.from(F.AFRIProjectType.projectType)
  @name("ProjectType")
  projectType: string;

  @Mapping.from(F.AFRIProjectType.grant)
  @name("GrantType_Group")
  grantTypeGroup: GrantTypeGroup;

  @attribute @name("FormVersion") formVersion: "2.0";
}

@ns(Namespaces.AFRI_Project_Type_2_0)
model GrantTypeGroup {
  @Mapping.from(F.AFRIGrant.type)
  @name("GrantType")
  grantType: string;

  @Mapping.from(F.AFRIGrant.faseType)
  @name("FASEType")
  faseType?: string;

  @Mapping.from(F.AFRIGrant.strengtheningType)
  @name("StrengtheningType")
  strengtheningType?: string;

  @Mapping.from(F.AFRIGrant.otherDescription)
  @name("OtherDescription")
  otherDescription?: string;
}
