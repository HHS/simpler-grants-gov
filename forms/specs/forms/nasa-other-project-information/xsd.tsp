import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";
import "#mapping/transforms.tsp";
import "#xsd/attachments.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

namespace XSD.NasaOtherProjectInformation10;

alias grantsGovXml = Mappings.Target.grantsGovXml;
alias Transformation = Mappings.Transforms.Transformation;
alias Form = Forms.NasaOtherProjectInformation.NasaOtherProjectInformation;
alias CivilService = Forms.NasaOtherProjectInformation.CivilService;
alias HistoricImpact = Forms.NasaOtherProjectInformation.HistoricImpact;
alias InternationalParticipation = Forms.NasaOtherProjectInformation.InternationalParticipation;
alias Att = XSD.Att;

@nsDeclarations
enum Namespaces {
  NASA_OtherProjectInformation: "http://apply.grants.gov/forms/NASA_OtherProjectInformation-V1.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
  codes: "http://apply.grants.gov/system/UniversalCodes-V2.0",
  glob: "http://apply.grants.gov/system/Global-V1.0",
  att: "http://apply.grants.gov/system/Attachments-V1.0",
}

@name("NASA_OtherProjectInformation")
@ns(Namespaces.NASA_OtherProjectInformation)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/NASA_OtherProjectInformation-V1.0.xsd")
@Mapping.for(grantsGovXml, Form)
model Root {
  @Mapping.from(Form.civilService)
  @name("NASACivilServicePersonnel")
  nasaCivilServicePersonnel: NASACivilServicePersonnel;

  @Mapping.from(Form.historicImpact)
  @name("HistoricImpact")
  historicImpact: HistoricImpactElements;

  @Mapping.from(Form.projectInternationalParticipation)
  @name("InternationalParticipation")
  internationalParticipation: InternationalParticipationElements;

  @Mapping.from(Form.programSpecificData)
  @name("PSDataAttach")
  programSpecificData?: Att.AttachedFileDataType;

  @name("AppendAttach")
  appendices?: Appendices;

  @name("LetterEndorsAttach")
  endorsementLetters?: EndorsementLetters;

  @name("IRBACUCLettersAttach")
  irbAndAcucLetters?: IrbAndAcucLetters;

  @attribute @name("FormVersion") formVersion: "1.0";
}

@ns(Namespaces.NASA_OtherProjectInformation)
model NASACivilServicePersonnel {
  @Mapping.from(Transform<Transformation.booleanToYesNo, CivilService.answer>)
  @name("CivilServicePersonnel")
  answer: string;

  @name("FYFTE1")
  year1?: FiscalYearEffort1;

  @name("FYFTE2")
  year2?: FiscalYearEffort2;

  @name("FYFTE3")
  year3?: FiscalYearEffort3;

  @name("FYFTE4")
  year4?: FiscalYearEffort4;

  @name("FYFTE5")
  year5?: FiscalYearEffort5;

  @name("FYFTE6")
  year6?: FiscalYearEffort6;
}

@ns(Namespaces.NASA_OtherProjectInformation)
model FiscalYearEffort1 {
  @Mapping.from(
    CivilService.fiscalYear1,
    When<Is<CivilService.answer, "eq", true>>
  )
  @name("FY1")
  fiscalYear?: string;

  @Mapping.from(
    CivilService.fullTimeEquivalents1,
    When<Is<CivilService.answer, "eq", true>>
  )
  @name("FTE1")
  fullTimeEquivalents?: string;
}

@ns(Namespaces.NASA_OtherProjectInformation)
model FiscalYearEffort2 {
  @Mapping.from(
    CivilService.fiscalYear2,
    When<Is<CivilService.answer, "eq", true>>
  )
  @name("FY2")
  fiscalYear?: string;

  @Mapping.from(
    CivilService.fullTimeEquivalents2,
    When<Is<CivilService.answer, "eq", true>>
  )
  @name("FTE2")
  fullTimeEquivalents?: string;
}

@ns(Namespaces.NASA_OtherProjectInformation)
model FiscalYearEffort3 {
  @Mapping.from(
    CivilService.fiscalYear3,
    When<Is<CivilService.answer, "eq", true>>
  )
  @name("FY3")
  fiscalYear?: string;

  @Mapping.from(
    CivilService.fullTimeEquivalents3,
    When<Is<CivilService.answer, "eq", true>>
  )
  @name("FTE3")
  fullTimeEquivalents?: string;
}

@ns(Namespaces.NASA_OtherProjectInformation)
model FiscalYearEffort4 {
  @Mapping.from(
    CivilService.fiscalYear4,
    When<Is<CivilService.answer, "eq", true>>
  )
  @name("FY4")
  fiscalYear?: string;

  @Mapping.from(
    CivilService.fullTimeEquivalents4,
    When<Is<CivilService.answer, "eq", true>>
  )
  @name("FTE4")
  fullTimeEquivalents?: string;
}

@ns(Namespaces.NASA_OtherProjectInformation)
model FiscalYearEffort5 {
  @Mapping.from(
    CivilService.fiscalYear5,
    When<Is<CivilService.answer, "eq", true>>
  )
  @name("FY5")
  fiscalYear?: string;

  @Mapping.from(
    CivilService.fullTimeEquivalents5,
    When<Is<CivilService.answer, "eq", true>>
  )
  @name("FTE5")
  fullTimeEquivalents?: string;
}

@ns(Namespaces.NASA_OtherProjectInformation)
model FiscalYearEffort6 {
  @Mapping.from(
    CivilService.fiscalYear6,
    When<Is<CivilService.answer, "eq", true>>
  )
  @name("FY6")
  fiscalYear?: string;

  @Mapping.from(
    CivilService.fullTimeEquivalents6,
    When<Is<CivilService.answer, "eq", true>>
  )
  @name("FTE6")
  fullTimeEquivalents?: string;
}

@ns(Namespaces.NASA_OtherProjectInformation)
model HistoricImpactElements {
  @Mapping.from(Transform<Transformation.booleanToYesNo, HistoricImpact.answer>)
  @name("HistoricImpactQ")
  answer: string;

  @Mapping.from(
    HistoricImpact.explanation,
    When<Is<HistoricImpact.answer, "eq", true>>
  )
  @name("HistoricImpactEx")
  explanation?: string;
}

@ns(Namespaces.NASA_OtherProjectInformation)
model InternationalParticipationElements {
  @Mapping.from(
    Transform<Transformation.booleanToYesNo, InternationalParticipation.answer>
  )
  @name("InternationalParticipationQ")
  answer: string;

  @Mapping.from(
    "Y: Yes",
    When<And<[
      Is<InternationalParticipation.answer, "eq", true>,
      Is<"PI", "in", InternationalParticipation.roles>
    ]>>
  )
  @name("InternationalParticipationPI")
  principalInvestigator?: "Y: Yes";

  @Mapping.from(
    "Y: Yes",
    When<And<[
      Is<InternationalParticipation.answer, "eq", true>,
      Is<"Co-I", "in", InternationalParticipation.roles>
    ]>>
  )
  @name("InternationalParticipationCo-I")
  coInvestigator?: "Y: Yes";

  @Mapping.from(
    "Y: Yes",
    When<And<[
      Is<InternationalParticipation.answer, "eq", true>,
      Is<"Collaborator", "in", InternationalParticipation.roles>
    ]>>
  )
  @name("InternationalParticipationCollaborator")
  collaborator?: "Y: Yes";

  @Mapping.from(
    "Y: Yes",
    When<And<[
      Is<InternationalParticipation.answer, "eq", true>,
      Is<"Equipment", "in", InternationalParticipation.roles>
    ]>>
  )
  @name("InternationalParticipationEquipment")
  equipment?: "Y: Yes";

  @Mapping.from(
    "Y: Yes",
    When<And<[
      Is<InternationalParticipation.answer, "eq", true>,
      Is<"Facility", "in", InternationalParticipation.roles>
    ]>>
  )
  @name("InternationalParticipationFacility")
  facility?: "Y: Yes";

  @Mapping.from(
    InternationalParticipation.explanation,
    When<Is<InternationalParticipation.answer, "eq", true>>
  )
  @name("InternationalParticipatioEx")
  explanation?: string;
}

@ns(Namespaces.att)
model Appendices {
  @Mapping.from(Form.appendices)
  @name("AttachedFile")
  @maxItems(100)
  attachedFile?: Att.AttachedFileDataType[];
}

@ns(Namespaces.att)
model EndorsementLetters {
  @Mapping.from(Form.endorsementLetters)
  @name("AttachedFile")
  @maxItems(100)
  attachedFile?: Att.AttachedFileDataType[];
}

@ns(Namespaces.att)
model IrbAndAcucLetters {
  @Mapping.from(Form.irbAndAcucLetters)
  @name("AttachedFile")
  @maxItems(100)
  attachedFile?: Att.AttachedFileDataType[];
}
