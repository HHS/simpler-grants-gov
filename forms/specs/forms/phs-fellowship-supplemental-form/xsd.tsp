import "@typespec/xml";
import "#mapping/transforms.tsp";
import "form-library-xml";
import "#mapping/targets.tsp";
import "#xsd/attachments.tsp";
import "./form.tsp";
using TypeSpec.Xml;
using SimplerForms;
namespace XSD.PhsFellowship;
alias Form = Forms.PhsFellowship.Fellowship;
alias Transform = Mappings.Transforms.Transformation;
alias target = Mappings.Target.grantsGovXml;
@nsDeclarations
enum Namespaces {
  f: "http://apply.grants.gov/forms/PHS_Fellowship_Supplemental_8_0-V8.0",
  att: "http://apply.grants.gov/system/Attachments-V1.0",
}
@name("PHS_Fellowship_Supplemental_8_0")
@ns(Namespaces.f)
@Mapping.for(target, Form)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/PHS_Fellowship_Supplemental_8_0-V8.0.xsd")
model Root {
  @attribute
  @ns(Namespaces.f)
  @name("FormVersion")
  version: "8.0";

  @name("Introduction")
  introduction?: Introduction;

  @name("CandidateSection")
  candidateSection: CandidateSection;

  @name("ResearchTrainingPlan")
  researchTrainingPlan: ResearchTrainingPlan;

  @name("CommitmentSection")
  commitmentSection?: CommitmentSection;

  @name("OtherResearchTrainingPlan")
  otherResearchTrainingPlan: OtherResearchTrainingPlan;

  @name("AdditionalInformation")
  additionalInformation: AdditionalInformation;

  @name("Budget")
  budget: Budget;

  @name("Appendix") appendix?: Appendix;
}

@ns(Namespaces.f)
model Introduction {
  @name("IntroductionToApplication")
  introductionToApplication?: {
    @ns(Namespaces.f)
    @name("attFile")
    @Mapping.from(
      Form.introductionToApplication,
      When<Forms.PhsFellowship.IntroductionApplies>
    )
    file: XSD.Att.AttachedFileDataType;
  };
}

@ns(Namespaces.f)
model CandidateSection {
  @name("Goals")
  goals: {
    @ns(Namespaces.f)
    @name("attFile")
    @Mapping.from(Form.goals)
    file: XSD.Att.AttachedFileDataType;
  };
}

@ns(Namespaces.f)
model ResearchTrainingPlan {
  @name("TrainingActivities")
  trainingActivities: {
    @ns(Namespaces.f)
    @name("attFile")
    @Mapping.from(Form.trainingActivities)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("ResearchProjectAims")
  researchProjectAims: {
    @ns(Namespaces.f)
    @name("attFile")
    @Mapping.from(Form.researchProjectAims)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("ResearchProjectStrategy")
  researchProjectStrategy: {
    @ns(Namespaces.f)
    @name("attFile")
    @Mapping.from(Form.researchProjectStrategy)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("ProgressReportPublicationList")
  progressReportPublicationList?: {
    @ns(Namespaces.f)
    @name("attFile")
    @Mapping.from(
      Form.progressReportPublicationList,
      When<Forms.PhsFellowship.ReportApplies>
    )
    file: XSD.Att.AttachedFileDataType;
  };

  @name("TrainingInResponsibleConductOfResearch")
  trainingInResponsibleConductOfResearch: {
    @ns(Namespaces.f)
    @name("attFile")
    @Mapping.from(Form.responsibleConductOfResearch)
    file: XSD.Att.AttachedFileDataType;
  };
}

@ns(Namespaces.f)
model CommitmentSection {
  @name("SponsorsCommitment")
  sponsorsCommitment?: {
    @ns(Namespaces.f)
    @name("attFile")
    @Mapping.from(Form.sponsorsCommitment)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("LettersOfSupport")
  lettersOfSupport?: {
    @ns(Namespaces.f)
    @name("attFile")
    @Mapping.from(Form.lettersOfSupport)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("CandidateContribution")
  candidateContribution?: {
    @ns(Namespaces.f)
    @name("attFile")
    @Mapping.from(Form.candidatesContribution)
    file: XSD.Att.AttachedFileDataType;
  };
}

@ns(Namespaces.f)
model OtherResearchTrainingPlan {
  @name("VertebrateAnimalsUsed")
  @Mapping.from(
    SimplerForms.Transform<Transform.booleanToYesNo, Form.vertebrateAnimalsUsed>
  )
  vertebrateAnimalsUsed: string;

  @name("AreAnimalsEuthanized")
  @Mapping.from(
    SimplerForms.Transform<
      Transform.booleanToYesNo,
      Form.areAnimalsEuthanized
    >,
    When<Forms.PhsFellowship.AnimalsUsed>
  )
  areAnimalsEuthanized?: string;

  @name("AVMAConsistentIndicator")
  @Mapping.from(
    SimplerForms.Transform<Transform.booleanToYesNo, Form.avmaConsistent>,
    When<Forms.PhsFellowship.AnimalsEuthanized>
  )
  avmaConsistent?: string;

  @name("EuthanasiaMethodDescription")
  @Mapping.from(
    Form.euthanasiaMethodDescription,
    When<Forms.PhsFellowship.MethodRequired>
  )
  euthanasiaMethodDescription?: string;

  @name("VertebrateAnimals")
  vertebrateAnimals?: {
    @ns(Namespaces.f)
    @name("attFile")
    @Mapping.from(Form.vertebrateAnimals, When<Forms.PhsFellowship.AnimalsUsed>)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("SelectAgentResearch")
  selectAgentResearch?: {
    @ns(Namespaces.f)
    @name("attFile")
    @Mapping.from(Form.selectAgentResearch)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("ResourceSharingPlan")
  resourceSharingPlans?: {
    @ns(Namespaces.f)
    @name("attFile")
    @Mapping.from(Form.resourceSharingPlans)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("OtherPlans")
  otherPlans?: {
    @ns(Namespaces.f)
    @name("attFile")
    @Mapping.from(Form.otherPlans)
    file: XSD.Att.AttachedFileDataType;
  };

  @name("KeyBiologicalAndOrChemicalResources")
  keyBiologicalAndOrChemicalResources?: {
    @ns(Namespaces.f)
    @name("attFile")
    @Mapping.from(Form.keyBiologicalAndOrChemicalResources)
    file: XSD.Att.AttachedFileDataType;
  };
}

@ns(Namespaces.f)
model AdditionalInformation {
  @name("StemCells")
  stemCells: StemCells;

  @name("AlernatePhoneNumber")
  @Mapping.from(Form.alternatePhoneNumber)
  alternatePhoneNumber?: string;

  @name("GraduateDegreeSought")
  graduateDegreeSought?: GraduateDegreeSought;

  @name("FieldOfTraining")
  @Mapping.from(Form.fieldOfTraining)
  fieldOfTraining: string;

  @name("CurrentPriorNRSASupportIndicator")
  @Mapping.from(
    SimplerForms.Transform<Transform.booleanToYesNo, Form.hasNrsaSupport>
  )
  hasNrsaSupport: string;

  @maxItems(4)
  @name("CurrentPriorNRSASupport")
  @Mapping.from(
    Form.priorSupportRecords,
    When<Is<Form.hasNrsaSupport, "eq", true>>
  )
  priorSupportRecords?: CurrentPriorNRSASupport[];

  @name("ConcurrentSupport")
  @Mapping.from(
    SimplerForms.Transform<Transform.booleanToYesNo, Form.concurrentSupport>
  )
  concurrentSupport: string;

  @name("ConcurrentSupportDescription")
  concurrentSupportDescription?: {
    @ns(Namespaces.f)
    @name("attFile")
    @Mapping.from(
      Form.concurrentSupportDescription,
      When<Is<Form.concurrentSupport, "eq", true>>
    )
    file: XSD.Att.AttachedFileDataType;
  };

  @name("USCitizen")
  @Mapping.from(
    SimplerForms.Transform<Transform.booleanToYesNo, Form.isUsCitizenOrNational>
  )
  usCitizen: string;

  @name("NonUSCitizen")
  @Mapping.from(
    Form.nonUsCitizenshipStatus,
    When<Is<Form.isUsCitizenOrNational, "eq", false>>
  )
  citizenshipStatus?: string;

  @name("PermanentResidentByAwardIndicator")
  @Mapping.from(
    SimplerForms.Transform<
      Transform.booleanToYesNo,
      Form.permanentResidentByAward
    >,
    When<And<[
      Is<Form.isUsCitizenOrNational, "eq", false>,
      Is<Form.nonUsCitizenshipStatus, "eq", "With a Temporary U.S. Visa">
    ]>>
  )
  permanentResidentByAwardIndicator?: string;

  @name("ChangeOfInstitution")
  @Mapping.from(
    SimplerForms.Transform<Transform.booleanToYesNo, Form.changeOfInstitution>
  )
  changeOfInstitution?: string;

  @name("FormerInstitution")
  @Mapping.from(
    Form.formerInstitution,
    When<Is<Form.changeOfInstitution, "eq", true>>
  )
  formerInstitution?: string;
}

@ns(Namespaces.f)
model StemCells {
  @name("isHumanStemCellsInvolved")
  @Mapping.from(
    SimplerForms.Transform<Transform.booleanToYesNo, Form.humanStemCells>
  )
  humanStemCells: string;

  @name("StemCellsIndicator")
  @Mapping.from(
    SimplerForms.Transform<
      Transform.booleanToYesNo,
      Form.registryNumberUnavailable
    >,
    When<Is<Form.humanStemCells, "eq", true>>
  )
  stemCellsIndicator?: string;

  @maxItems(20)
  @name("CellLines")
  @Mapping.from(
    Form.registryNumbers,
    When<And<[
      Is<Form.humanStemCells, "eq", true>,
      Not<Is<Form.registryNumberUnavailable, "eq", true>>
    ]>>
  )
  cellLines?: string[];
}

@ns(Namespaces.f)
model GraduateDegreeSought {
  @name("DegreeType")
  @Mapping.from(Form.degreeType, When<Exists<Form.degreeType>>)
  degreeType: string;

  @name("OtherDegreeTypeText")
  @Mapping.from(Form.otherDegreeTypeText, When<Forms.PhsFellowship.OtherDegree>)
  otherDegreeTypeText?: string;

  @name("DegreeDate")
  // Grants.gov displays MM/YYYY but submits YYYY-MM.
  @Mapping.from(
    SimplerForms.Transform<Transform.monthYearToIso, Form.degreeDate>,
    When<Exists<Form.degreeType>>
  )
  degreeDate: string;
}

@ns(Namespaces.f)
model CurrentPriorNRSASupport {
  @name("Level")
  @Mapping.from(Forms.PhsFellowship.PriorSupport.level)
  level: string;

  @name("Type")
  @Mapping.from(Forms.PhsFellowship.PriorSupport.supportType)
  supportType: string;

  @name("StartDate")
  @Mapping.from(Forms.PhsFellowship.PriorSupport.startDate)
  startDate?: plainDate;

  @name("EndDate")
  @Mapping.from(Forms.PhsFellowship.PriorSupport.endDate)
  endDate?: plainDate;

  @name("GrantNumber")
  @Mapping.from(Forms.PhsFellowship.PriorSupport.grantNumber)
  grantNumber?: string;
}

@ns(Namespaces.f)
model Budget {
  @name("TuitionAndFeesRequested")
  @Mapping.from(
    Lookup<
      Path<[Form.tuition, Forms.PhsFellowship.Tuition.requested]>,
      In = #{ `None Requested`: "N: No", `Funds Requested`: "Y: Yes" }
    >
  )
  tuitionAndFeesRequested: string;

  @name("TuitionRequestedYear1")
  @Mapping.from(
    Path<[Form.tuition, Forms.PhsFellowship.Tuition.year1]>,
    When<Is<
      Path<[Form.tuition, Forms.PhsFellowship.Tuition.requested]>,
      "eq",
      "Funds Requested"
    >>
  )
  tuitionRequestedYear1?: string;

  @name("TuitionRequestedYear2")
  @Mapping.from(
    Path<[Form.tuition, Forms.PhsFellowship.Tuition.year2]>,
    When<Is<
      Path<[Form.tuition, Forms.PhsFellowship.Tuition.requested]>,
      "eq",
      "Funds Requested"
    >>
  )
  tuitionRequestedYear2?: string;

  @name("TuitionRequestedYear3")
  @Mapping.from(
    Path<[Form.tuition, Forms.PhsFellowship.Tuition.year3]>,
    When<Is<
      Path<[Form.tuition, Forms.PhsFellowship.Tuition.requested]>,
      "eq",
      "Funds Requested"
    >>
  )
  tuitionRequestedYear3?: string;

  @name("TuitionRequestedYear4")
  @Mapping.from(
    Path<[Form.tuition, Forms.PhsFellowship.Tuition.year4]>,
    When<Is<
      Path<[Form.tuition, Forms.PhsFellowship.Tuition.requested]>,
      "eq",
      "Funds Requested"
    >>
  )
  tuitionRequestedYear4?: string;

  @name("TuitionRequestedYear5")
  @Mapping.from(
    Path<[Form.tuition, Forms.PhsFellowship.Tuition.year5]>,
    When<Is<
      Path<[Form.tuition, Forms.PhsFellowship.Tuition.requested]>,
      "eq",
      "Funds Requested"
    >>
  )
  tuitionRequestedYear5?: string;

  @name("TuitionRequestedYear6")
  @Mapping.from(
    Path<[Form.tuition, Forms.PhsFellowship.Tuition.year6]>,
    When<Is<
      Path<[Form.tuition, Forms.PhsFellowship.Tuition.requested]>,
      "eq",
      "Funds Requested"
    >>
  )
  tuitionRequestedYear6?: string;

  @name("TuitionRequestedTotal")
  @Mapping.from(
    Path<[Form.tuition, Forms.PhsFellowship.Tuition.total]>,
    When<Is<
      Path<[Form.tuition, Forms.PhsFellowship.Tuition.requested]>,
      "eq",
      "Funds Requested"
    >>
  )
  tuitionRequestedTotal?: string;

  @name("ChildcareCostsRequested")
  @Mapping.from(
    Lookup<
      Path<[Form.childcare, Forms.PhsFellowship.Childcare.requested]>,
      In = #{ `None Requested`: "N: No", `Funds Requested`: "Y: Yes" }
    >
  )
  childcareCostsRequested: string;

  @name("ChildcareRequestedYear1")
  @Mapping.from(
    Path<[Form.childcare, Forms.PhsFellowship.Childcare.year1]>,
    When<Is<
      Path<[Form.childcare, Forms.PhsFellowship.Childcare.requested]>,
      "eq",
      "Funds Requested"
    >>
  )
  childcareRequestedYear1?: string;

  @name("ChildcareRequestedYear2")
  @Mapping.from(
    Path<[Form.childcare, Forms.PhsFellowship.Childcare.year2]>,
    When<Is<
      Path<[Form.childcare, Forms.PhsFellowship.Childcare.requested]>,
      "eq",
      "Funds Requested"
    >>
  )
  childcareRequestedYear2?: string;

  @name("ChildcareRequestedYear3")
  @Mapping.from(
    Path<[Form.childcare, Forms.PhsFellowship.Childcare.year3]>,
    When<Is<
      Path<[Form.childcare, Forms.PhsFellowship.Childcare.requested]>,
      "eq",
      "Funds Requested"
    >>
  )
  childcareRequestedYear3?: string;

  @name("ChildcareRequestedYear4")
  @Mapping.from(
    Path<[Form.childcare, Forms.PhsFellowship.Childcare.year4]>,
    When<Is<
      Path<[Form.childcare, Forms.PhsFellowship.Childcare.requested]>,
      "eq",
      "Funds Requested"
    >>
  )
  childcareRequestedYear4?: string;

  @name("ChildcareRequestedYear5")
  @Mapping.from(
    Path<[Form.childcare, Forms.PhsFellowship.Childcare.year5]>,
    When<Is<
      Path<[Form.childcare, Forms.PhsFellowship.Childcare.requested]>,
      "eq",
      "Funds Requested"
    >>
  )
  childcareRequestedYear5?: string;

  @name("ChildcareRequestedYear6")
  @Mapping.from(
    Path<[Form.childcare, Forms.PhsFellowship.Childcare.year6]>,
    When<Is<
      Path<[Form.childcare, Forms.PhsFellowship.Childcare.requested]>,
      "eq",
      "Funds Requested"
    >>
  )
  childcareRequestedYear6?: string;

  @name("ChildcareRequestedTotal")
  @Mapping.from(
    Path<[Form.childcare, Forms.PhsFellowship.Childcare.total]>,
    When<Is<
      Path<[Form.childcare, Forms.PhsFellowship.Childcare.requested]>,
      "eq",
      "Funds Requested"
    >>
  )
  childcareRequestedTotal?: string;

  @name("InstitutionalBaseSalary")
  @Mapping.from(Form.institutionalBaseSalary)
  institutionalBaseSalary?: InstitutionalBaseSalary;

  @name("FederalStipendRequested")
  @Mapping.from(Form.federalStipendRequested)
  federalStipendRequested?: FederalStipendRequested;

  @name("SupplementationFromOtherSources")
  @Mapping.from(Form.supplementationFromOtherSources)
  supplementationFromOtherSources?: SupplementationFromOtherSources;
}

@ns(Namespaces.f)
model InstitutionalBaseSalary {
  @name("Amount")
  @Mapping.from(Forms.PhsFellowship.InstitutionalSalary.amount)
  amount: string;

  @name("AcademicPeriod")
  @Mapping.from(Forms.PhsFellowship.InstitutionalSalary.academicPeriod)
  academicPeriod: string;

  @name("NumberOfMonths")
  @Mapping.from(Forms.PhsFellowship.InstitutionalSalary.numberOfMonths)
  numberOfMonths: numeric;
}

@ns(Namespaces.f)
model FederalStipendRequested {
  @name("Amount")
  @Mapping.from(Forms.PhsFellowship.FederalStipend.amount)
  amount: string;

  @name("NumberOfMonths")
  @Mapping.from(Forms.PhsFellowship.FederalStipend.numberOfMonths)
  numberOfMonths: numeric;
}

@ns(Namespaces.f)
model SupplementationFromOtherSources {
  @name("Amount")
  @Mapping.from(Forms.PhsFellowship.OtherFunding.amount)
  amount: string;

  @name("NumberOfMonths")
  @Mapping.from(Forms.PhsFellowship.OtherFunding.numberOfMonths)
  numberOfMonths: numeric;

  @name("Type")
  @Mapping.from(Forms.PhsFellowship.OtherFunding.type)
  type: string;

  @name("Source")
  @Mapping.from(Forms.PhsFellowship.OtherFunding.source)
  source: string;
}
@ns(Namespaces.att)
model Appendix {
  @name("AttachedFile")
  @Mapping.from(Form.appendix)
  @maxItems(100)
  files: XSD.Att.AttachedFileDataType[];
}
