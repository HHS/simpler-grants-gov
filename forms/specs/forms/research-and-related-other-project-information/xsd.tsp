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
alias Transformation = Mappings.Transforms.Transformation;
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
  @Mapping.from(
    Transform<
      ExemptionTransform.mapValues,
      Path<[Form.humanSubjects, Input.HumanSubjects.exemptionNumbers]>,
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
    >,
    When<And<[
      Is<Path<[Form.humanSubjects, Input.HumanSubjects.involved]>, "eq", true>,
      Is<Path<[Form.humanSubjects, Input.HumanSubjects.exempt]>, "eq", true>
    ]>>
  )
  @name("ExemptionNumber")
  @minItems(1)
  @maxItems(8)
  exemptionNumber: ExemptionCategory[];
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model HumanSubjectsSupplement {
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[Form.humanSubjects, Input.HumanSubjects.exempt]>
    >,
    When<Is<
      Path<[Form.humanSubjects, Input.HumanSubjects.involved]>,
      "eq",
      true
    >>
  )
  @name("ExemptFedReg")
  exemptFedReg?: string;

  @name("ExemptionNumbers")
  exemptionNumbers?: ExemptionNumbers;

  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[Form.humanSubjects, Input.HumanSubjects.irbPending]>
    >,
    When<And<[
      Is<Path<[Form.humanSubjects, Input.HumanSubjects.involved]>, "eq", true>,
      Is<Path<[Form.humanSubjects, Input.HumanSubjects.exempt]>, "eq", false>
    ]>>
  )
  @name("HumanSubjectIRBReviewIndicator")
  humanSubjectIRBReviewIndicator?: string;

  @Mapping.from(
    Path<[Form.humanSubjects, Input.HumanSubjects.irbApprovalDate]>,
    When<And<[
      Is<Path<[Form.humanSubjects, Input.HumanSubjects.involved]>, "eq", true>,
      Is<
        Path<[Form.humanSubjects, Input.HumanSubjects.irbPending]>,
        "eq",
        false
      >,
      Is<Path<[Form.humanSubjects, Input.HumanSubjects.exempt]>, "eq", false>
    ]>>
  )
  @name("HumanSubjectIRBReviewDate")
  humanSubjectIRBReviewDate?: plainDate;

  @Mapping.from(
    Path<[Form.humanSubjects, Input.HumanSubjects.assuranceNumber]>,
    When<Is<
      Path<[Form.humanSubjects, Input.HumanSubjects.involved]>,
      "eq",
      true
    >>
  )
  @name("HumanSubjectAssuranceNumber")
  @minLength(1)
  @maxLength(10)
  humanSubjectAssuranceNumber?: string;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model VertebrateAnimalsSupplement {
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[Form.vertebrateAnimals, Input.AnimalUse.iacucPending]>
    >,
    When<Is<Path<[Form.vertebrateAnimals, Input.AnimalUse.used]>, "eq", true>>
  )
  @name("VertebrateAnimalsIACUCReviewIndicator")
  vertebrateAnimalsIACUCReviewIndicator?: string;

  @Mapping.from(
    Path<[Form.vertebrateAnimals, Input.AnimalUse.iacucApprovalDate]>,
    When<And<[
      Is<Path<[Form.vertebrateAnimals, Input.AnimalUse.used]>, "eq", true>,
      Is<
        Path<[Form.vertebrateAnimals, Input.AnimalUse.iacucPending]>,
        "eq",
        false
      >
    ]>>
  )
  @name("VertebrateAnimalsIACUCApprovalDateReviewDate")
  vertebrateAnimalsIACUCApprovalDateReviewDate?: plainDate;

  @Mapping.from(
    Path<[Form.vertebrateAnimals, Input.AnimalUse.assuranceNumber]>,
    When<Is<Path<[Form.vertebrateAnimals, Input.AnimalUse.used]>, "eq", true>>
  )
  @name("AssuranceNumber")
  @minLength(1)
  @maxLength(9)
  assuranceNumber?: string;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model EnvironmentalExemption {
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[
        Form.environmentalImpact,
        Input.EnvironmentalImpact.assessmentOrExemption,
        Input.AssessmentOrExemption.answer
      ]>
    >,
    When<Is<
      Path<[Form.environmentalImpact, Input.EnvironmentalImpact.answer]>,
      "eq",
      true
    >>
  )
  @name("EnvironmentalExemptionIndicator")
  environmentalExemptionIndicator: string;

  @Mapping.from(
    Path<[
      Form.environmentalImpact,
      Input.EnvironmentalImpact.assessmentOrExemption,
      Input.AssessmentOrExemption.explanation
    ]>,
    When<And<[
      Is<
        Path<[Form.environmentalImpact, Input.EnvironmentalImpact.answer]>,
        "eq",
        true
      >,
      Is<
        Path<[
          Form.environmentalImpact,
          Input.EnvironmentalImpact.assessmentOrExemption,
          Input.AssessmentOrExemption.answer
        ]>,
        "eq",
        true
      >
    ]>>
  )
  @name("EnvironmentalExemptionExplanation")
  @minLength(1)
  @maxLength(55)
  environmentalExemptionExplanation?: string;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model EnvironmentalImpactElements {
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[Form.environmentalImpact, Input.EnvironmentalImpact.answer]>
    >
  )
  @name("EnvironmentalImpactIndicator")
  environmentalImpactIndicator: string;

  @Mapping.from(
    Path<[Form.environmentalImpact, Input.EnvironmentalImpact.explanation]>,
    When<Is<
      Path<[Form.environmentalImpact, Input.EnvironmentalImpact.answer]>,
      "eq",
      true
    >>
  )
  @name("EnvironmentalImpactExplanation")
  @minLength(1)
  @maxLength(55)
  environmentalImpactExplanation?: string;

  @name("EnvironmentalExemption")
  environmentalExemption?: EnvironmentalExemption;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model InternationalActivitiesElements {
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[Form.internationalActivities, Input.InternationalActivities.answer]>
    >
  )
  @name("InternationalActivitiesIndicator")
  internationalActivitiesIndicator: string;

  @Mapping.from(
    Path<[
      Form.internationalActivities,
      Input.InternationalActivities.countries
    ]>,
    When<Is<
      Path<[
        Form.internationalActivities,
        Input.InternationalActivities.answer
      ]>,
      "eq",
      true
    >>
  )
  @name("ActivitiesPartnershipsCountries")
  @minLength(1)
  @maxLength(55)
  activitiesPartnershipsCountries?: string;

  @Mapping.from(
    Path<[
      Form.internationalActivities,
      Input.InternationalActivities.explanation
    ]>
  )
  @name("InternationalActivitiesExplanation")
  @minLength(1)
  @maxLength(55)
  internationalActivitiesExplanation?: string;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model AbstractAttachments {
  @Mapping.from(Form.projectSummaryAbstract)
  @name("AbstractAttachment")
  abstractAttachment: Att.AttachedFileDataType;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model ProjectNarrativeAttachments {
  @Mapping.from(Form.projectNarrative)
  @name("ProjectNarrativeAttachment")
  projectNarrativeAttachment: Att.AttachedFileDataType;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model BibliographyAttachments {
  @Mapping.from(Form.bibliographyReferencesCited)
  @name("BibliographyAttachment")
  bibliographyAttachment: Att.AttachedFileDataType;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model FacilitiesAttachments {
  @Mapping.from(Form.facilitiesOtherResources)
  @name("FacilitiesAttachment")
  facilitiesAttachment: Att.AttachedFileDataType;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model EquipmentAttachments {
  @Mapping.from(Form.equipment)
  @name("EquipmentAttachment")
  equipmentAttachment: Att.AttachedFileDataType;
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
model OtherAttachments {
  @Mapping.from(Form.otherAttachments)
  @name("OtherAttachment")
  @minItems(1)
  otherAttachment: Att.AttachedFileDataType[];
}

@ns(Namespaces.RR_OtherProjectInfo_1_4)
@name("RR_OtherProjectInfo_1_4")
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/RR_OtherProjectInfo_1_4-V1.4.xsd")
@Mapping.for(target, Form)
model Root {
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[Form.humanSubjects, Input.HumanSubjects.involved]>
    >
  )
  @name("HumanSubjectsIndicator")
  humanSubjectsIndicator: string;

  @name("HumanSubjectsSupplement")
  humanSubjectsSupplement?: HumanSubjectsSupplement;

  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[Form.vertebrateAnimals, Input.AnimalUse.used]>
    >
  )
  @name("VertebrateAnimalsIndicator")
  vertebrateAnimalsIndicator: string;

  @name("VertebrateAnimalsSupplement")
  vertebrateAnimalsSupplement?: VertebrateAnimalsSupplement;

  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Form.proprietaryInformationIncluded
    >
  )
  @name("ProprietaryInformationIndicator")
  proprietaryInformationIndicator: string;

  @name("EnvironmentalImpact")
  environmentalImpact: EnvironmentalImpactElements;

  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[Form.historicSite, Input.HistoricSite.answer]>
    >
  )
  @name("HistoricDesignation")
  historicDesignation: string;

  @Mapping.from(
    Path<[Form.historicSite, Input.HistoricSite.explanation]>,
    When<Is<Path<[Form.historicSite, Input.HistoricSite.answer]>, "eq", true>>
  )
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
