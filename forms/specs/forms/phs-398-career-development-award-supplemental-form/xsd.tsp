import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";
import "#mapping/targets.tsp";
import "#mapping/transforms.tsp";
import "#xsd/attachments.tsp";
import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

namespace XSD.Phs398CareerDevelopmentAwardSupplemental;

alias grantsGovXml = Mappings.Target.grantsGovXml;
alias Transformation = Mappings.Transforms.Transformation;
alias Form = Forms.Phs398CareerDevelopmentAwardSupplemental.Form;

@nsDeclarations
enum Namespaces {
  PHS398_CareerDevelopmentAwardSup_6_0: "http://apply.grants.gov/forms/PHS398_CareerDevelopmentAwardSup_6_0-V6.0",
  att: "http://apply.grants.gov/system/Attachments-V1.0",
}

@name("PHS398_CareerDevelopmentAwardSup_6_0")
@ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/PHS398_CareerDevelopmentAwardSup_6_0-V6.0.xsd")
@Mapping.for(grantsGovXml, Form)
model Root {
  @name("CareerDevelopmentAwardAttachments")
  careerDevelopmentAwardAttachments?: Attachments;

  @name("CitizenshipIndicator")
  @Mapping.from(
    Transform<Transformation.booleanToYesNo, Form.isUsCitizenOrNational>
  )
  citizenshipIndicator: string;

  @Mapping.from(
    Form.nonUsCitizenshipStatus,
    When<Is<Form.isUsCitizenOrNational, "eq", false>>
  )
  @name("isNonUSCitizenship")
  nonUsCitizenship?: string;

  @Mapping.from(
    Transform<Transformation.booleanToYesNo, Form.permanentResidentByAward>,
    When<And<[
      Is<Form.isUsCitizenOrNational, "eq", false>,
      Is<Form.nonUsCitizenshipStatus, "eq", "Temporary U.S. Visa">
    ]>>
  )
  @name("PermanentResidentByAwardIndicator")
  permanentResidentByAwardIndicator?: string;

  @attribute @name("FormVersion") formVersion: "6.0";
}

@ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
model Attachments {
  @name("IntroductionToApplication")
  introductionToApplication?: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.introductionToApplication)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("CandidateInformationAndGoals")
  candidateInformationAndGoals?: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.candidateInformationAndGoals)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("SpecificAims")
  specificAims?: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.specificAims)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("ResearchStrategy")
  researchStrategy: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.researchStrategy)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("ProgressReportPublicationList")
  progressReportPublicationList?: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.progressReportPublicationList)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("ResponsibleConductOfResearch")
  responsibleConductOfResearch?: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.responsibleConductOfResearch)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("MentoringPlan")
  mentoringPlan?: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.mentoringPlan)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("StatementsOfSupport")
  statementsOfSupport?: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.statementsOfSupport)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("LettersOfSupport")
  lettersOfSupport?: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.lettersOfSupport)
    file: XSD.Att.AttachedFileDataType;
  };

  // The wire element keeps the spelling in the original XSD.
  @name("InsitutionalEnvironment")
  institutionalEnvironment?: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.institutionalEnvironment)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("InstitutionalCommitment")
  institutionalCommitment?: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.institutionalCommitment)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("CandidatesContribution")
  candidatesContribution?: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.candidatesContribution)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("VertebrateAnimals")
  vertebrateAnimals?: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.vertebrateAnimals)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("SelectAgentResearch")
  selectAgentResearch?: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.selectAgentResearch)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("ConsortiumContractualArrangements")
  consortiumContractualArrangements?: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.consortiumContractualArrangements)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("ResourceSharingPlans")
  resourceSharingPlans?: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.resourceSharingPlans)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("OtherPlans")
  otherPlans?: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.otherPlans)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("KeyBiologicalAndOrChemicalResources")
  keyBiologicalAndOrChemicalResources?: {
    @ns(Namespaces.PHS398_CareerDevelopmentAwardSup_6_0)
    @name("attFile")
    @Mapping.from(Form.keyBiologicalAndOrChemicalResources)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("Appendix")
  appendix?: Appendix;
}

@ns(Namespaces.att)
model Appendix {
  @name("AttachedFile")
  @Mapping.from(Form.appendix)
  @maxItems(100)
  attachedFile: XSD.Att.AttachedFileDataType[];
}
