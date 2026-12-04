import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** NEHInstitutionalProfile-V1.0.xsd */
namespace XSD.NEHInstitutionalProfile10;

alias xml = Mappings.Target.grantsGovXml;
alias F = Forms.NEHInstitutionalProfile;
alias Previous = Forms.NEHInstitutionalProfile.NEHPreviousApplications;

@nsDeclarations
enum Namespaces {
  NEHInstitutionalProfile: "http://apply.grants.gov/forms/NEHInstitutionalProfile-V1.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
  codes: "http://apply.grants.gov/system/UniversalCodes-V2.0",
  glob: "http://apply.grants.gov/system/Global-V1.0",
}

@name("NEHInstitutionalProfile")
@ns(Namespaces.NEHInstitutionalProfile)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/NEHInstitutionalProfile-V1.0.xsd")
@Mapping.from(xml, F.NEHInstitutionalProfile)
model Root {
  @Mapping.from(xml, F.NEHProfile.operatingBudget)
  @name("OperatingBudget")
  operatingBudget: string;

  @Mapping.from(xml, F.NEHProfile.fullTimeStaff)
  @name("FullTimeStaff")
  fullTimeStaff: string;

  @Mapping.from(xml, F.NEHProfile.partTimeStaff)
  @name("PartTimeStaff")
  partTimeStaff: string;

  @Mapping.from(xml, F.NEHProfile.volunteers)
  @name("Volunteers")
  volunteers: string;

  @Mapping.from(xml, F.NEHProfile.daysOpen)
  @name("DaysOpen")
  daysOpen: string;

  // An organization new to NEH is new to every NEH program, so both read the one answer.
  @Mapping.from(xml, F.NEHInstitutionalProfile.previousApplications)
  @Mapping.match(#{
    `This application is the first submitted by the organization to NEH.`: "Y: Yes",
    `This application is the first submitted by the organization to this NEH program.`: "N: No",
    `The organization has applied to this NEH program before.`: "N: No",
  })
  @name("NewToAgency")
  newToAgency?: string;

  @Mapping.from(xml, F.NEHInstitutionalProfile.previousApplications)
  @Mapping.match(#{
    `This application is the first submitted by the organization to NEH.`: "Y: Yes",
    `This application is the first submitted by the organization to this NEH program.`: "Y: Yes",
    `The organization has applied to this NEH program before.`: "N: No",
  })
  @name("NewToProgram")
  newToProgram?: string;

  @attribute @name("FormVersion") formVersion: "1.0";
}
