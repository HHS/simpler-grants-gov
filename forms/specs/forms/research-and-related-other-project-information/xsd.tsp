import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";
import "#mapping/transforms.tsp";
import "#xsd/attachments.tsp";

import "./form.tsp";

using SimplerForms;
using TypeSpec.Xml;

// @Mapping.match looks up the entire list. The map_values transform runs
// inside the list and converts each selected number to its Grants.gov code.
@Mapping.transforms(ExemptionTransform)
namespace XSD.RROtherProjectInformation14;

enum ExemptionTransform {
  mapValues: "map_values",
}

alias Input = Forms.ResearchAndRelatedOtherProjectInformation;
alias target = Mappings.Target.grantsGovXml;
alias Transform = Mappings.Transforms.Transformation;
alias Form = Input.ResearchAndRelatedOtherProjectInformation;

@nsDeclarations
enum Namespaces {
  RR_OtherProjectInfo_1_4: "http://apply.grants.gov/forms/RR_OtherProjectInfo_1_4-V1.4",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
  glob: "http://apply.grants.gov/system/Global-V1.0",
  att: "http://apply.grants.gov/system/Attachments-V1.0",
}

enum ExemptionCategory {
  e1: "E1",
  e2: "E2",
  e3: "E3",
  e4: "E4",
  e5: "E5",
  e6: "E6",
  e7: "E7",
  e8: "E8",
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model ExemptionNumbers {
  @Mapping.from(target, Input.HumanSubjects.exemptionNumbers)
  @Mapping.transform(
    ExemptionTransform.mapValues,
    #{
      mappings: #{
        `1`: "E1",
        `2`: "E2",
        `3`: "E3",
        `4`: "E4",
        `5`: "E5",
        `6`: "E6",
        `7`: "E7",
        `8`: "E8",
      },
    }
  )
  @name("ExemptionNumber")
  @minItems(1)
  @maxItems(8)
  exemptionNumber: ExemptionCategory[];
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model HumanSubjectsSupplement {
  @Mapping.from(target, Input.HumanSubjects.exempt)
  @Mapping.transform(Transform.booleanToYesNo)
  @name("ExemptFedReg")
  exemptFedReg?: string;

  @Mapping.when(Input.HumanSubjects.exempt, Operator.equals, true)
  @name("ExemptionNumbers")
  exemptionNumbers?: ExemptionNumbers;

  @Mapping.from(target, Input.HumanSubjects.irbPending)
  @Mapping.transform(Transform.booleanToYesNo)
  @Mapping.when(Input.HumanSubjects.exempt, Operator.equals, false)
  @name("HumanSubjectIRBReviewIndicator")
  humanSubjectIRBReviewIndicator?: string;

  @Mapping.from(target, Input.HumanSubjects.irbApprovalDate)
  @Mapping.when(Input.HumanSubjects.irbPending, Operator.equals, false)
  @Mapping.when(Input.HumanSubjects.exempt, Operator.equals, false)
  @name("HumanSubjectIRBReviewDate")
  humanSubjectIRBReviewDate?: plainDate;

  @Mapping.from(target, Input.HumanSubjects.assuranceNumber)
  @name("HumanSubjectAssuranceNumber")
  @minLength(1)
  @maxLength(10)
  humanSubjectAssuranceNumber?: string;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model VertebrateAnimalsSupplement {
  @Mapping.from(target, Input.AnimalUse.iacucPending)
  @Mapping.transform(Transform.booleanToYesNo)
  @name("VertebrateAnimalsIACUCReviewIndicator")
  vertebrateAnimalsIACUCReviewIndicator?: string;

  @Mapping.from(target, Input.AnimalUse.iacucApprovalDate)
  @Mapping.when(Input.AnimalUse.iacucPending, Operator.equals, false)
  @name("VertebrateAnimalsIACUCApprovalDateReviewDate")
  vertebrateAnimalsIACUCApprovalDateReviewDate?: plainDate;

  @Mapping.from(target, Input.AnimalUse.assuranceNumber)
  @name("AssuranceNumber")
  @minLength(1)
  @maxLength(9)
  assuranceNumber?: string;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model EnvironmentalExemption {
  @Mapping.from(target, Input.AssessmentOrExemption.answer)
  @Mapping.transform(Transform.booleanToYesNo)
  @name("EnvironmentalExemptionIndicator")
  environmentalExemptionIndicator: string;

  @Mapping.from(target, Input.AssessmentOrExemption.explanation)
  @Mapping.when(Input.AssessmentOrExemption.answer, Operator.equals, true)
  @name("EnvironmentalExemptionExplanation")
  @minLength(1)
  @maxLength(55)
  environmentalExemptionExplanation?: string;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model EnvironmentalImpactElements {
  @Mapping.from(target, Input.EnvironmentalImpact.answer)
  @Mapping.transform(Transform.booleanToYesNo)
  @name("EnvironmentalImpactIndicator")
  environmentalImpactIndicator: string;

  @Mapping.from(target, Input.EnvironmentalImpact.explanation)
  @Mapping.when(Input.EnvironmentalImpact.answer, Operator.equals, true)
  @name("EnvironmentalImpactExplanation")
  @minLength(1)
  @maxLength(55)
  environmentalImpactExplanation?: string;

  @Mapping.when(Input.EnvironmentalImpact.answer, Operator.equals, true)
  @name("EnvironmentalExemption")
  environmentalExemption?: EnvironmentalExemption;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model InternationalActivitiesElements {
  @Mapping.from(target, Input.InternationalActivities.answer)
  @Mapping.transform(Transform.booleanToYesNo)
  @name("InternationalActivitiesIndicator")
  internationalActivitiesIndicator: string;

  @Mapping.from(target, Input.InternationalActivities.countries)
  @Mapping.when(Input.InternationalActivities.answer, Operator.equals, true)
  @name("ActivitiesPartnershipsCountries")
  @minLength(1)
  @maxLength(55)
  activitiesPartnershipsCountries?: string;

  @Mapping.from(target, Input.InternationalActivities.explanation)
  @name("InternationalActivitiesExplanation")
  @minLength(1)
  @maxLength(55)
  internationalActivitiesExplanation?: string;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model AbstractAttachments {
  @Mapping.from(target, Form.projectSummaryAbstract)
  @name("AbstractAttachment")
  abstractAttachment: Att.AttachedFileDataType;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model ProjectNarrativeAttachments {
  @Mapping.from(target, Form.projectNarrative)
  @name("ProjectNarrativeAttachment")
  projectNarrativeAttachment: Att.AttachedFileDataType;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model BibliographyAttachments {
  @Mapping.from(target, Form.bibliographyReferencesCited)
  @name("BibliographyAttachment")
  bibliographyAttachment: Att.AttachedFileDataType;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model FacilitiesAttachments {
  @Mapping.from(target, Form.facilitiesOtherResources)
  @name("FacilitiesAttachment")
  facilitiesAttachment: Att.AttachedFileDataType;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model EquipmentAttachments {
  @Mapping.from(target, Form.equipment)
  @name("EquipmentAttachment")
  equipmentAttachment: Att.AttachedFileDataType;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model OtherAttachments {
  @Mapping.from(target, Form.otherAttachments)
  @name("OtherAttachment")
  @minItems(1)
  otherAttachment: Att.AttachedFileDataType[];
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
@name("RR_OtherProjectInfo_1_4")
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/RR_OtherProjectInfo_1_4-V1.4.xsd")
@Mapping.from(target, Form)
model Root {
  @Mapping.from(target, Input.HumanSubjects.involved)
  @Mapping.transform(Transform.booleanToYesNo)
  @name("HumanSubjectsIndicator")
  humanSubjectsIndicator: string;

  @Mapping.when(Input.HumanSubjects.involved, Operator.equals, true)
  @name("HumanSubjectsSupplement")
  humanSubjectsSupplement?: HumanSubjectsSupplement;

  @Mapping.from(target, Input.AnimalUse.used)
  @Mapping.transform(Transform.booleanToYesNo)
  @name("VertebrateAnimalsIndicator")
  vertebrateAnimalsIndicator: string;

  @Mapping.when(Input.AnimalUse.used, Operator.equals, true)
  @name("VertebrateAnimalsSupplement")
  vertebrateAnimalsSupplement?: VertebrateAnimalsSupplement;

  @Mapping.from(target, Form.proprietaryInformationIncluded)
  @Mapping.transform(Transform.booleanToYesNo)
  @name("ProprietaryInformationIndicator")
  proprietaryInformationIndicator: string;

  @name("EnvironmentalImpact")
  environmentalImpact: EnvironmentalImpactElements;

  @Mapping.from(target, Input.HistoricSite.answer)
  @Mapping.transform(Transform.booleanToYesNo)
  @name("HistoricDesignation")
  historicDesignation: string;

  @Mapping.from(target, Input.HistoricSite.explanation)
  @Mapping.when(Input.HistoricSite.answer, Operator.equals, true)
  @name("HistoricDesignationExplanation")
  @minLength(1)
  @maxLength(55)
  historicDesignationExplanation?: string;

  @name("InternationalActivities")
  internationalActivities: InternationalActivitiesElements;

  @name("AbstractAttachments")
  abstractAttachments?: AbstractAttachments;

  @name("ProjectNarrativeAttachments")
  projectNarrativeAttachments?: ProjectNarrativeAttachments;

  @name("BibliographyAttachments")
  bibliographyAttachments?: BibliographyAttachments;

  @name("FacilitiesAttachments")
  facilitiesAttachments?: FacilitiesAttachments;

  @name("EquipmentAttachments")
  equipmentAttachments?: EquipmentAttachments;

  @name("OtherAttachments")
  otherAttachments?: OtherAttachments;

  @attribute @name("FormVersion") formVersion: "1.4";
}
