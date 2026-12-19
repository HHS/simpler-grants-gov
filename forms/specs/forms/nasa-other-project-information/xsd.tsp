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
@Mapping.from(grantsGovXml, Form)
model Root {
  @Mapping.from(grantsGovXml, Form.civilService)
  @name("NASACivilServicePersonnel")
  nasaCivilServicePersonnel: NASACivilServicePersonnel;

  @Mapping.from(grantsGovXml, Form.historicImpact)
  @name("HistoricImpact")
  historicImpact: HistoricImpactElements;

  @Mapping.from(grantsGovXml, Form.projectInternationalParticipation)
  @name("InternationalParticipation")
  internationalParticipation: InternationalParticipationElements;

  @Mapping.from(grantsGovXml, Form.programSpecificData)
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
  @Mapping.from(grantsGovXml, CivilService.answer)
  @Mapping.transform(Transformation.booleanToYesNo)
  @name("CivilServicePersonnel")
  answer: string;

  @Mapping.when(CivilService.answer, Operator.equals, true)
  @name("FYFTE1")
  year1?: FiscalYearEffort1;

  @Mapping.when(CivilService.answer, Operator.equals, true)
  @name("FYFTE2")
  year2?: FiscalYearEffort2;

  @Mapping.when(CivilService.answer, Operator.equals, true)
  @name("FYFTE3")
  year3?: FiscalYearEffort3;

  @Mapping.when(CivilService.answer, Operator.equals, true)
  @name("FYFTE4")
  year4?: FiscalYearEffort4;

  @Mapping.when(CivilService.answer, Operator.equals, true)
  @name("FYFTE5")
  year5?: FiscalYearEffort5;

  @Mapping.when(CivilService.answer, Operator.equals, true)
  @name("FYFTE6")
  year6?: FiscalYearEffort6;
}

@ns(Namespaces.NASA_OtherProjectInformation)
model FiscalYearEffort1 {
  @Mapping.from(grantsGovXml, CivilService.fiscalYear1)
  @name("FY1")
  fiscalYear?: string;

  @Mapping.from(grantsGovXml, CivilService.fullTimeEquivalents1)
  @name("FTE1")
  fullTimeEquivalents?: string;
}

@ns(Namespaces.NASA_OtherProjectInformation)
model FiscalYearEffort2 {
  @Mapping.from(grantsGovXml, CivilService.fiscalYear2)
  @name("FY2")
  fiscalYear?: string;

  @Mapping.from(grantsGovXml, CivilService.fullTimeEquivalents2)
  @name("FTE2")
  fullTimeEquivalents?: string;
}

@ns(Namespaces.NASA_OtherProjectInformation)
model FiscalYearEffort3 {
  @Mapping.from(grantsGovXml, CivilService.fiscalYear3)
  @name("FY3")
  fiscalYear?: string;

  @Mapping.from(grantsGovXml, CivilService.fullTimeEquivalents3)
  @name("FTE3")
  fullTimeEquivalents?: string;
}

@ns(Namespaces.NASA_OtherProjectInformation)
model FiscalYearEffort4 {
  @Mapping.from(grantsGovXml, CivilService.fiscalYear4)
  @name("FY4")
  fiscalYear?: string;

  @Mapping.from(grantsGovXml, CivilService.fullTimeEquivalents4)
  @name("FTE4")
  fullTimeEquivalents?: string;
}

@ns(Namespaces.NASA_OtherProjectInformation)
model FiscalYearEffort5 {
  @Mapping.from(grantsGovXml, CivilService.fiscalYear5)
  @name("FY5")
  fiscalYear?: string;

  @Mapping.from(grantsGovXml, CivilService.fullTimeEquivalents5)
  @name("FTE5")
  fullTimeEquivalents?: string;
}

@ns(Namespaces.NASA_OtherProjectInformation)
model FiscalYearEffort6 {
  @Mapping.from(grantsGovXml, CivilService.fiscalYear6)
  @name("FY6")
  fiscalYear?: string;

  @Mapping.from(grantsGovXml, CivilService.fullTimeEquivalents6)
  @name("FTE6")
  fullTimeEquivalents?: string;
}

@ns(Namespaces.NASA_OtherProjectInformation)
model HistoricImpactElements {
  @Mapping.from(grantsGovXml, HistoricImpact.answer)
  @Mapping.transform(Transformation.booleanToYesNo)
  @name("HistoricImpactQ")
  answer: string;

  @Mapping.from(grantsGovXml, HistoricImpact.explanation)
  @Mapping.when(HistoricImpact.answer, Operator.equals, true)
  @name("HistoricImpactEx")
  explanation?: string;
}

@ns(Namespaces.NASA_OtherProjectInformation)
model InternationalParticipationElements {
  @Mapping.from(grantsGovXml, InternationalParticipation.answer)
  @Mapping.transform(Transformation.booleanToYesNo)
  @name("InternationalParticipationQ")
  answer: string;

  @Mapping.when(InternationalParticipation.answer, Operator.equals, true)
  @Mapping.when(InternationalParticipation.roles, Operator.contains, "PI")
  @name("InternationalParticipationPI")
  principalInvestigator?: "Y: Yes";

  @Mapping.when(InternationalParticipation.answer, Operator.equals, true)
  @Mapping.when(InternationalParticipation.roles, Operator.contains, "Co-I")
  @name("InternationalParticipationCo-I")
  coInvestigator?: "Y: Yes";

  @Mapping.when(InternationalParticipation.answer, Operator.equals, true)
  @Mapping.when(
    InternationalParticipation.roles,
    Operator.contains,
    "Collaborator"
  )
  @name("InternationalParticipationCollaborator")
  collaborator?: "Y: Yes";

  @Mapping.when(InternationalParticipation.answer, Operator.equals, true)
  @Mapping.when(
    InternationalParticipation.roles,
    Operator.contains,
    "Equipment"
  )
  @name("InternationalParticipationEquipment")
  equipment?: "Y: Yes";

  @Mapping.when(InternationalParticipation.answer, Operator.equals, true)
  @Mapping.when(InternationalParticipation.roles, Operator.contains, "Facility")
  @name("InternationalParticipationFacility")
  facility?: "Y: Yes";

  @Mapping.from(grantsGovXml, InternationalParticipation.explanation)
  @Mapping.when(InternationalParticipation.answer, Operator.equals, true)
  @name("InternationalParticipatioEx")
  explanation?: string;
}

@ns(Namespaces.att)
model Appendices {
  @Mapping.from(grantsGovXml, Form.appendices)
  @name("AttachedFile")
  @maxItems(100)
  attachedFile?: Att.AttachedFileDataType[];
}

@ns(Namespaces.att)
model EndorsementLetters {
  @Mapping.from(grantsGovXml, Form.endorsementLetters)
  @name("AttachedFile")
  @maxItems(100)
  attachedFile?: Att.AttachedFileDataType[];
}

@ns(Namespaces.att)
model IrbAndAcucLetters {
  @Mapping.from(grantsGovXml, Form.irbAndAcucLetters)
  @name("AttachedFile")
  @maxItems(100)
  attachedFile?: Att.AttachedFileDataType[];
}
