import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";
import "#mapping/transforms.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** AD_3030_2_0-V2.0.xsd */
namespace XSD.AD30302;

alias grantsGovXml = Mappings.Target.grantsGovXml;
alias Transformation = Mappings.Transforms.Transformation;
alias AD3030 = Forms.AD3030.AD3030;
alias Signer = Forms.AD3030.AD3030Signer;

@nsDeclarations
enum Namespaces {
  AD_3030_2_0: "http://apply.grants.gov/forms/AD_3030_2_0-V2.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
  codes: "http://apply.grants.gov/system/UniversalCodes-V2.0",
}

@name("AD_3030_2_0")
@ns(Namespaces.AD_3030_2_0)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/AD_3030_2_0-V2.0.xsd")
@Mapping.for(grantsGovXml, AD3030)
model Root {
  @Mapping.from(AD3030.organizationName)
  @name("ApplicantName")
  applicantName: string;

  @Mapping.from(AD3030.applicantAddress)
  @name("ApplicantAddress")
  applicantAddress: string;

  @Mapping.from(AD3030.taxIdNumber)
  @name("TaxIDNumber")
  taxIdNumber: string;

  @Mapping.from(
    Transform<Transformation.booleanToYesNo, AD3030.applicantFelony>
  )
  @name("ApplicantFelony")
  applicantFelony: string;

  @Mapping.from(
    Transform<Transformation.booleanToYesNo, AD3030.unpaidFederalTax>
  )
  @name("UnpaidFederalTax")
  unpaidFederalTax: string;

  @Mapping.from(Path<[AD3030.signer, Signer.signature]>)
  @name("AORSignature")
  aorSignature: string;

  @Mapping.from(Path<[AD3030.signer, Signer.title]>)
  @name("Title")
  title: string;

  @Mapping.from(Path<[AD3030.signer, Signer.dateSigned]>)
  @name("DateSigned")
  dateSigned: plainDate;

  @attribute @name("FormVersion") formVersion: "2.0";
}
