import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";
import "#mapping/transforms.tsp";
import "#xsd/attachments.tsp";
import "#xsd/global-library.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** ED_SF424_Supplement_4_0-V4.0.xsd */
namespace XSD.EDSF424Supplement40;

alias xml = Mappings.Target.grantsGovXml;
alias yesNo = Mappings.Transforms.Transformation.booleanToYesNo;
alias GlobLib = XSD.GlobLib;
alias F = Forms.EDSF424Supplement;
alias Human = Forms.EDSF424Supplement.EDHumanSubjects;
alias Babaa = Forms.EDSF424Supplement.EDBabaaApplicability;

const noviceNotApplicable = "N/A. This item is not applicable because the program competition’s notice inviting applications (NIA) does not include a definition of either “New Potential Grantee” or “Novice Applicant.”";

@nsDeclarations
enum Namespaces {
  ED_SF424_Supplement_4_0: "http://apply.grants.gov/forms/ED_SF424_Supplement_4_0-V4.0",
  att: "http://apply.grants.gov/system/Attachments-V1.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
  glob: "http://apply.grants.gov/system/Global-V1.0",
}

@name("ED_SF424_Supplement_4_0")
@ns(Namespaces.ED_SF424_Supplement_4_0)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/ED_SF424_Supplement_4_0-V4.0.xsd")
@Mapping.from(xml, F.EDSF424Supplement)
model Root {
  @Mapping.from(xml, F.EDContacts.projectDirector)
  @name("ProjectDirector")
  projectDirector: ProjectDirector;

  @Mapping.from(xml, F.EDIdentifiers.opeId)
  @name("OPEID")
  opeid?: string;

  @Mapping.from(xml, F.EDIdentifiers.schoolId)
  @name("SchoolID")
  schoolID?: string;

  @Mapping.from(xml, F.EDIdentifiers.districtId)
  @name("DistrictID")
  districtID?: string;

  // 2a's N/A answer writes NotApplicable; Yes or No writes IsNoviceApplicant instead.
  @Mapping.when(
    F.EDNoviceApplicant.answer,
    Operator.equals,
    noviceNotApplicable
  )
  @Mapping.from(xml, F.EDNoviceApplicant.answer)
  @Mapping.match(#{
    `N/A. This item is not applicable because the program competition’s notice inviting applications (NIA) does not include a definition of either “New Potential Grantee” or “Novice Applicant.”`: "Y: Yes",
  })
  @name("NotApplicable")
  notApplicable?: string;

  @Mapping.when(
    F.EDNoviceApplicant.answer,
    Operator.notEquals,
    noviceNotApplicable
  )
  @Mapping.from(xml, F.EDNoviceApplicant.answer)
  @Mapping.match(#{ Yes: "Y: Yes", No: "N: No" })
  @name("IsNoviceApplicant")
  isNoviceApplicant?: string;

  // DAT 2-4: blank unless 2a is Yes.
  @Mapping.when(F.EDNoviceApplicant.answer, Operator.equals, "Yes")
  @Mapping.from(xml, F.EDNoviceApplicant.preferencePoints)
  @name("NIAPreferencePoints")
  niaPreferencePoints?: int32;

  @Mapping.from(xml, Human.involved)
  @Mapping.transform(yesNo)
  @name("IsHumanResearch")
  isHumanResearch: string;

  // DAT 3-4: blank unless 3a is Yes.
  @Mapping.when(Human.involved, Operator.equals, true)
  @Mapping.from(xml, Human.exempt)
  @Mapping.transform(yesNo)
  @name("IsHumanResearchExempt")
  isHumanResearchExempt?: string;

  @Mapping.from(xml, F.EDExemptions.exemption1)
  @Mapping.transform(yesNo)
  @name("ExemptionNumber1")
  exemptionNumber1?: string;

  @Mapping.from(xml, F.EDExemptions.exemption2)
  @Mapping.transform(yesNo)
  @name("ExemptionNumber2")
  exemptionNumber2?: string;

  @Mapping.from(xml, F.EDExemptions.exemption3)
  @Mapping.transform(yesNo)
  @name("ExemptionNumber3")
  exemptionNumber3?: string;

  @Mapping.from(xml, F.EDExemptions.exemption4)
  @Mapping.transform(yesNo)
  @name("ExemptionNumber4")
  exemptionNumber4?: string;

  @Mapping.from(xml, F.EDExemptions.exemption5)
  @Mapping.transform(yesNo)
  @name("ExemptionNumber5")
  exemptionNumber5?: string;

  @Mapping.from(xml, F.EDExemptions.exemption6)
  @Mapping.transform(yesNo)
  @name("ExemptionNumber6")
  exemptionNumber6?: string;

  @Mapping.from(xml, F.EDExemptions.exemption7)
  @Mapping.transform(yesNo)
  @name("ExemptionNumber7")
  exemptionNumber7?: string;

  @Mapping.from(xml, F.EDExemptions.exemption8)
  @Mapping.transform(yesNo)
  @name("ExemptionNumber8")
  exemptionNumber8?: string;

  @Mapping.from(xml, Human.assuranceNumber)
  @name("AssuranceNumber")
  assuranceNumber?: string;

  @Mapping.from(xml, Human.narrative)
  @name("Attachment")
  attachment?: XSD.Att.AttachedFileDataType;

  @Mapping.from(xml, F.EDBabaa.applicability)
  @Mapping.match(#{
    `This application does not include any infrastructure projects or activities and therefore IS NOT subject the BABAA domestic sourcing requirements.`: "N: No",
    `This application IS subject to the BABAA domestic sourcing requirements, because the proposed grant project described in this application includes the following infrastructure projects or activities:`: "Y: Yes",
  })
  @name("SubjecttoBABAA")
  subjecttoBABAA?: string;

  @Mapping.from(xml, F.EDBabaa.construction)
  @Mapping.transform(yesNo)
  @name("Construction")
  construction?: string;

  @Mapping.from(xml, F.EDBabaa.remodeling)
  @Mapping.transform(yesNo)
  @name("Remodeling")
  remodeling?: string;

  @Mapping.from(xml, F.EDBabaa.broadbandInfrastructure)
  @Mapping.transform(yesNo)
  @name("BroadbandInfrastructure")
  broadbandInfrastructure?: string;

  @Mapping.from(xml, F.EDBabaa.pageNumbers)
  @name("PageNumbers")
  pageNumbers?: string;

  @attribute @name("FormVersion") formVersion: "4.0";
}

/** `ED_SF424_Supplement_4_0_ProjectDirector_DataType` */
@ns(Namespaces.ED_SF424_Supplement_4_0)
model ProjectDirector {
  @Mapping.from(xml, F.EDProjectDirector.name)
  @name("Name")
  name: GlobLib.HumanNameDataType;

  @Mapping.from(xml, F.EDProjectDirector.levelOfEffort)
  @name("ProjectDirectorLevelOfEffort")
  projectDirectorLevelOfEffort: int32;

  @Mapping.from(xml, F.EDProjectDirector.address)
  @name("Address")
  address: GlobLib.AddressDataTypeV3;

  @Mapping.from(xml, F.EDProjectDirector.phone)
  @name("Phone")
  phone: string;

  @Mapping.from(xml, F.EDProjectDirector.fax)
  @name("Fax")
  fax?: string;

  @Mapping.from(xml, F.EDProjectDirector.email)
  @name("Email")
  email: string;

  @Mapping.from(xml, F.EDProjectDirector.alternateEmail)
  @name("AlternateEmail")
  alternateEmail?: string;
}
