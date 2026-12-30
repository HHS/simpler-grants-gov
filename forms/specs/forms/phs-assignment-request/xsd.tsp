import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** PHS_AssignmentRequestForm_4_0-V4.0.xsd */
namespace XSD.PHSAssignmentRequest40;

alias xml = Mappings.Target.grantsGovXml;
alias F = Forms.PHSAssignmentRequest.PHSAssignmentRequest;

@nsDeclarations
enum Namespaces {
  PHS_AssignmentRequestForm_4_0: "http://apply.grants.gov/forms/PHS_AssignmentRequestForm_4_0-V4.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
}

@Mapping.for(xml, F)
@name("PHS_AssignmentRequestForm_4_0")
@ns(Namespaces.PHS_AssignmentRequestForm_4_0)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/PHS_AssignmentRequestForm_4_0-V4.0.xsd")
model Root {
  @Mapping.from(Item<F.awardingComponents, 0>)
  @name("SuggestedAwardingComponent1")
  suggestedAwardingComponent1?: string;

  @Mapping.from(Item<F.awardingComponents, 1>)
  @name("SuggestedAwardingComponent2")
  suggestedAwardingComponent2?: string;

  @Mapping.from(Item<F.awardingComponents, 2>)
  @name("SuggestedAwardingComponent3")
  suggestedAwardingComponent3?: string;

  @Mapping.from(Item<F.studySections, 0>)
  @name("SuggestedStudySection1")
  suggestedStudySection1?: string;

  @Mapping.from(Item<F.studySections, 1>)
  @name("SuggestedStudySection2")
  suggestedStudySection2?: string;

  @Mapping.from(Item<F.studySections, 2>)
  @name("SuggestedStudySection3")
  suggestedStudySection3?: string;

  @Mapping.from(F.rationale)
  @name("RationaleSuggestions")
  rationaleSuggestions?: string;

  @Mapping.from(Item<F.expertiseAreas, 0>)
  @name("Expertise1")
  expertise1?: string;

  @Mapping.from(Item<F.expertiseAreas, 1>)
  @name("Expertise2")
  expertise2?: string;

  @Mapping.from(Item<F.expertiseAreas, 2>)
  @name("Expertise3")
  expertise3?: string;

  @Mapping.from(Item<F.expertiseAreas, 3>)
  @name("Expertise4")
  expertise4?: string;

  @Mapping.from(Item<F.expertiseAreas, 4>)
  @name("Expertise5")
  expertise5?: string;

  @Mapping.from(F.reviewersToAvoid)
  @name("NotReview")
  notReview?: string;

  @attribute @name("FormVersion") formVersion: "4.0";
}
