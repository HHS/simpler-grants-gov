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

/** ED_SF424_Supplement_4_1-V4.1.xsd */
namespace XSD.EDSF424Supplement41;

alias xml = Mappings.Target.grantsGovXml;
alias yesNo = Mappings.Transforms.Transformation.booleanToYesNo;
alias GlobLib = XSD.GlobLib;
alias F = Forms.EDSF424Supplement;
alias Human = Forms.EDSF424Supplement.EDHumanSubjects;
alias Babaa = Forms.EDSF424Supplement.EDBabaaApplicability;

@nsDeclarations
enum Namespaces {
  ED_SF424_Supplement_4_1: "http://apply.grants.gov/forms/ED_SF424_Supplement_4_1-V4.1",
  att: "http://apply.grants.gov/system/Attachments-V1.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
  glob: "http://apply.grants.gov/system/Global-V1.0",
}

@Mapping.for(xml, F.EDSF424Supplement)
@name("ED_SF424_Supplement_4_1")
@ns(Namespaces.ED_SF424_Supplement_4_1)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/ED_SF424_Supplement_4_1-V4.1.xsd")
model Root {
  @Mapping.from(
    Path<[F.EDSF424Supplement.contacts, F.EDContacts.projectDirector]>
  )
  @name("ProjectDirector")
  projectDirector: ProjectDirector;

  @Mapping.from(Path<[F.EDSF424Supplement.identifiers, F.EDIdentifiers.opeId]>)
  @name("OPEID")
  opeid?: string;

  @Mapping.from(
    Path<[F.EDSF424Supplement.identifiers, F.EDIdentifiers.schoolId]>
  )
  @name("SchoolID")
  schoolID?: string;

  @Mapping.from(
    Path<[F.EDSF424Supplement.identifiers, F.EDIdentifiers.districtId]>
  )
  @name("DistrictID")
  districtID?: string;

  @Mapping.from(
    Transform<
      yesNo,
      Path<[F.EDSF424Supplement.gepaAssurance, F.EDGepaAssurance.assured]>
    >
  )
  @name("Compliance")
  compliance: string;

  @Mapping.from(
    Path<[F.EDSF424Supplement.gepaAssurance, F.EDGepaAssurance.pageNumbers]>
  )
  @name("CompliancePages")
  compliancePages: string;

  // 3a's N/A answer writes NotApplicable; Yes or No writes IsNewGrantee instead.
  @Mapping.from(
    Lookup<
      Path<[
        F.EDSF424Supplement.newPotentialGrantee,
        F.EDNewPotentialGrantee.answer
      ]>,
      In = #{
        `N/A. This item is not applicable because the program competition’s notice inviting applications (NIA) does not include a definition “New Potential Grantee.”`: "Y: Yes",
      }
    >,
    When<Is<
      Path<[
        F.EDSF424Supplement.newPotentialGrantee,
        F.EDNewPotentialGrantee.answer
      ]>,
      "eq",
      F.EDNewPotentialGranteeAnswer.notApplicable
    >>
  )
  @name("NotApplicable")
  notApplicable?: string;

  @Mapping.from(
    Lookup<
      Path<[
        F.EDSF424Supplement.newPotentialGrantee,
        F.EDNewPotentialGrantee.answer
      ]>,
      In = #{ Yes: "Y: Yes", No: "N: No" }
    >,
    When<Not<Is<
      Path<[
        F.EDSF424Supplement.newPotentialGrantee,
        F.EDNewPotentialGrantee.answer
      ]>,
      "eq",
      F.EDNewPotentialGranteeAnswer.notApplicable
    >>>
  )
  @name("IsNewGrantee")
  isNewGrantee?: string;

  @Mapping.from(
    Transform<
      yesNo,
      Path<[
        F.EDSF424Supplement.compliance,
        F.EDCompliance.humanSubjects,
        Human.involved
      ]>
    >
  )
  @name("IsHumanResearch")
  isHumanResearch: string;

  // DAT 4-4: blank unless 4a is Yes.
  @Mapping.from(
    Transform<
      yesNo,
      Path<[
        F.EDSF424Supplement.compliance,
        F.EDCompliance.humanSubjects,
        Human.exempt
      ]>
    >,
    When<Is<
      Path<[
        F.EDSF424Supplement.compliance,
        F.EDCompliance.humanSubjects,
        Human.involved
      ]>,
      "eq",
      true
    >>
  )
  @name("IsHumanResearchExempt")
  isHumanResearchExempt?: string;

  @Mapping.from(
    Transform<
      yesNo,
      Path<[
        F.EDSF424Supplement.compliance,
        F.EDCompliance.humanSubjects,
        F.EDHumanSubjects.exemptions,
        F.EDExemptions.exemption1
      ]>
    >
  )
  @name("ExemptionNumber1")
  exemptionNumber1?: string;

  @Mapping.from(
    Transform<
      yesNo,
      Path<[
        F.EDSF424Supplement.compliance,
        F.EDCompliance.humanSubjects,
        F.EDHumanSubjects.exemptions,
        F.EDExemptions.exemption2
      ]>
    >
  )
  @name("ExemptionNumber2")
  exemptionNumber2?: string;

  @Mapping.from(
    Transform<
      yesNo,
      Path<[
        F.EDSF424Supplement.compliance,
        F.EDCompliance.humanSubjects,
        F.EDHumanSubjects.exemptions,
        F.EDExemptions.exemption3
      ]>
    >
  )
  @name("ExemptionNumber3")
  exemptionNumber3?: string;

  @Mapping.from(
    Transform<
      yesNo,
      Path<[
        F.EDSF424Supplement.compliance,
        F.EDCompliance.humanSubjects,
        F.EDHumanSubjects.exemptions,
        F.EDExemptions.exemption4
      ]>
    >
  )
  @name("ExemptionNumber4")
  exemptionNumber4?: string;

  @Mapping.from(
    Transform<
      yesNo,
      Path<[
        F.EDSF424Supplement.compliance,
        F.EDCompliance.humanSubjects,
        F.EDHumanSubjects.exemptions,
        F.EDExemptions.exemption5
      ]>
    >
  )
  @name("ExemptionNumber5")
  exemptionNumber5?: string;

  @Mapping.from(
    Transform<
      yesNo,
      Path<[
        F.EDSF424Supplement.compliance,
        F.EDCompliance.humanSubjects,
        F.EDHumanSubjects.exemptions,
        F.EDExemptions.exemption6
      ]>
    >
  )
  @name("ExemptionNumber6")
  exemptionNumber6?: string;

  @Mapping.from(
    Transform<
      yesNo,
      Path<[
        F.EDSF424Supplement.compliance,
        F.EDCompliance.humanSubjects,
        F.EDHumanSubjects.exemptions,
        F.EDExemptions.exemption7
      ]>
    >
  )
  @name("ExemptionNumber7")
  exemptionNumber7?: string;

  @Mapping.from(
    Transform<
      yesNo,
      Path<[
        F.EDSF424Supplement.compliance,
        F.EDCompliance.humanSubjects,
        F.EDHumanSubjects.exemptions,
        F.EDExemptions.exemption8
      ]>
    >
  )
  @name("ExemptionNumber8")
  exemptionNumber8?: string;

  @Mapping.from(
    Path<[
      F.EDSF424Supplement.compliance,
      F.EDCompliance.humanSubjects,
      Human.assuranceNumber
    ]>
  )
  @name("AssuranceNumber")
  assuranceNumber?: string;

  @Mapping.from(
    Path<[
      F.EDSF424Supplement.compliance,
      F.EDCompliance.humanSubjects,
      Human.narrative
    ]>
  )
  @name("Attachment")
  attachment?: XSD.Att.AttachedFileDataType;

  @Mapping.from(
    Lookup<
      Path<[F.EDSF424Supplement.babaa, F.EDBabaa.applicability]>,
      In = #{
        `This application does not include any infrastructure projects or activities and therefore IS NOT subject the BABAA domestic sourcing requirements.`: "N: No",
        `This application IS subject to the BABAA domestic sourcing requirements, because the proposed grant project described in this application includes the following infrastructure projects or activities:`: "Y: Yes",
      }
    >
  )
  @name("SubjecttoBABAA")
  subjecttoBABAA?: string;

  @Mapping.from(
    Transform<yesNo, Path<[F.EDSF424Supplement.babaa, F.EDBabaa.construction]>>
  )
  @name("Construction")
  construction?: string;

  @Mapping.from(
    Transform<yesNo, Path<[F.EDSF424Supplement.babaa, F.EDBabaa.remodeling]>>
  )
  @name("Remodeling")
  remodeling?: string;

  @Mapping.from(
    Transform<
      yesNo,
      Path<[F.EDSF424Supplement.babaa, F.EDBabaa.broadbandInfrastructure]>
    >
  )
  @name("BroadbandInfrastructure")
  broadbandInfrastructure?: string;

  @Mapping.from(Path<[F.EDSF424Supplement.babaa, F.EDBabaa.pageNumbers]>)
  @name("PageNumbers")
  pageNumbers?: string;

  @attribute @name("FormVersion") formVersion: "4.1";
}

/** `ED_SF424_Supplement_4_1_ProjectDirector_DataType` */
@ns(Namespaces.ED_SF424_Supplement_4_1)
model ProjectDirector {
  @Mapping.from(F.EDProjectDirector.name)
  @name("Name")
  name: GlobLib.HumanNameDataType;

  @Mapping.from(F.EDProjectDirector.levelOfEffort)
  @name("ProjectDirectorLevelOfEffort")
  projectDirectorLevelOfEffort: int32;

  @Mapping.from(F.EDProjectDirector.address)
  @name("Address")
  address: GlobLib.AddressDataTypeV3;

  @Mapping.from(F.EDProjectDirector.phone)
  @name("Phone")
  phone: string;

  @Mapping.from(F.EDProjectDirector.fax)
  @name("Fax")
  fax?: string;

  @Mapping.from(F.EDProjectDirector.email)
  @name("Email")
  email: string;

  @Mapping.from(F.EDProjectDirector.alternateEmail)
  @name("AlternateEmail")
  alternateEmail?: string;
}
