import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";
import "#xsd/neh.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** SupplementaryCoverSheetforNEHStateCouncils-V1.0.xsd */
namespace XSD.NEHStateCouncils10;

alias xml = Mappings.Target.grantsGovXml;
alias F = Forms.NEHStateCouncils;

@nsDeclarations
enum Namespaces {
  SupplementaryCoverSheetforNEHStateCouncils: "http://apply.grants.gov/forms/SupplementaryCoverSheetforNEHStateCouncils-V1.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
  glob: "http://apply.grants.gov/system/Global-V1.0",
}

/** NEH's code for each state humanities council, from the DAT. */
const councilCodes = #{
  `Alabama Humanities Foundation`: "701603",
  `Alaska Humanities Forum`: "701602",
  `Amerika Samoa Humanities Council`: "710527",
  `Arizona Humanities`: "700126",
  `Arkansas Humanities Council`: "701601",
  `Cal Humanities`: "700232",
  `Colorado Humanities`: "701689",
  `Connecticut Humanities Council`: "701694",
  `Delaware Humanities Forum`: "701702",
  `Florida Humanities Council`: "700490",
  `Fundacion Puertorriquena de las Humanidades`: "700521",
  `Georgia Humanities Council`: "701737",
  `Guam Humanities Council`: "709481",
  `Hawai'i Council for the Humanities`: "701752",
  `Humanities Council of Washington, DC`: "700392",
  `Humanities Council SC`: "701607",
  `Humanities Iowa`: "701769",
  `Humanities Montana`: "700828",
  `Humanities Nebraska`: "700961",
  `Humanities Tennessee`: "701879",
  `Humanities Texas`: "701330",
  `Humanities Washington`: "701905",
  `Idaho Humanities Council`: "701648",
  `Illinois Humanities Council`: "701759",
  `Indiana Humanities`: "700614",
  `Kansas Humanities Council`: "701778",
  `Kentucky Humanities Council, Inc`: "701780",
  `Louisiana Endowment for the Humanities`: "700735",
  `Maine Humanities Council`: "701799",
  `Maryland Humanities Council, Inc.`: "701806",
  `Mass Humanities`: "701808",
  `Michigan Humanities Council`: "701813",
  `Minnesota Humanities Center`: "700812",
  `Mississippi Humanities Council`: "701820",
  `Missouri Humanities Council`: "701821",
  `Nevada Humanities`: "701842",
  `New Hampshire Humanities Council`: "701844",
  `New Jersey Council for the Humanities`: "700976",
  `New Mexico Humanities Council`: "701605",
  `New York Council for the Humanities`: "700991",
  `North Carolina Humanities Council`: "701851",
  `North Dakota Humanities Council`: "701852",
  `Northern Marianas Humanities Council`: "709321",
  `Ohio Humanities Council`: "701037",
  `Oklahoma Humanities Council`: "701857",
  `Oregon Humanities`: "701860",
  `Pennsylvania Humanities Council`: "701130",
  `Rhode Island Council for the Humanities`: "701943",
  `South Dakota Humanities Council`: "701965",
  `Utah Humanities Council`: "701901",
  `Vermont Humanities Council`: "701395",
  `Virgin Islands Humanities Council`: "703136",
  `Virginia Foundation for the Humanities`: "701974",
  `West Virginia Humanities Council`: "701758",
  `Wisconsin Humanities Council`: "701914",
  `Wyoming Humanities Council`: "701919",
};

@Mapping.for(xml, F.NEHStateCouncilsCoverSheet)
@name("SupplementaryCoverSheetforNEHStateCouncils")
@ns(Namespaces.SupplementaryCoverSheetforNEHStateCouncils)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/SupplementaryCoverSheetforNEHStateCouncils-V1.0.xsd")
model Root {
  @Mapping.from(
    Lookup<
      Path<[
        F.NEHStateCouncilsCoverSheet.contacts,
        F.NEHContacts.projectDirector,
        F.NEHProjectDirector.fieldOfStudy
      ]>,
      In = XSD.NEH.fieldOfStudyCodes
    >
  )
  @name("PDMajorField")
  pdMajorField: string;

  @Mapping.from(
    Lookup<
      Path<[F.NEHStateCouncilsCoverSheet.applicant, F.NEHApplicant.type]>,
      In = councilCodes
    >
  )
  @name("OrganizationType")
  organizationType: string;

  @name("ApplicationInfoGroup")
  applicationInfoGroup: ApplicationInfoGroup;

  @attribute @name("FormVersion") formVersion: "1.0";
}

@ns(Namespaces.SupplementaryCoverSheetforNEHStateCouncils)
model ApplicationInfoGroup {
  @Mapping.from(
    Path<[
      F.NEHStateCouncilsCoverSheet.application,
      F.NEHApplication.applicationType
    ]>
  )
  @name("TypeofApplication")
  typeofApplication: string;

  @Mapping.from(
    Path<[
      F.NEHStateCouncilsCoverSheet.application,
      F.NEHApplication.priorAwardNumber
    ]>
  )
  @name("SupGrantNumber")
  supGrantNumber?: string;

  @Mapping.from(
    Lookup<
      Item<
        Path<[
          F.NEHStateCouncilsCoverSheet.classification,
          F.NEHClassification.disciplines
        ]>,
        0
      >,
      In = XSD.NEH.disciplineCodes
    >
  )
  @name("ProjFieldCode")
  projFieldCode: string;

  @Mapping.from(
    Lookup<
      Item<
        Path<[
          F.NEHStateCouncilsCoverSheet.classification,
          F.NEHClassification.disciplines
        ]>,
        1
      >,
      In = XSD.NEH.disciplineCodes
    >
  )
  @name("ProjFieldCode2")
  projFieldCode2?: string;

  @Mapping.from(
    Lookup<
      Item<
        Path<[
          F.NEHStateCouncilsCoverSheet.classification,
          F.NEHClassification.disciplines
        ]>,
        2
      >,
      In = XSD.NEH.disciplineCodes
    >
  )
  @name("ProjFieldCode3")
  projFieldCode3?: string;
}
