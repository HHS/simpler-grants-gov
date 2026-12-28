import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/types/attachment.tsp";

import "./examples.tsp";
import "./fragments.tsp";

using SimplerForms;

namespace Forms.NasaOtherProjectInformation;

@Sgg.sync(#{
  instructions: "0b9fa850-a47c-4ad2-8129-b7ea328aafba",
  xml: "mapping",
})
@Meta.form(#{
  id: "nasa-other-project-information",
  formName: "NASA – Other Project Information",
})
@GrantsGov.form(#{
  legacyFormId: 303,
  shortFormName: "NASA_OtherProjectInformation",
  formVersion: "1.0",
  agencyCode: "SGG",
  ombNumber: "2700-0092",
  expirationDate: "2026-09-30",
})
@example(Examples.noFollowUps, #{ title: "No follow-up questions apply" })
@example(
  Examples.withFollowUps,
  #{ title: "NASA participation, explanations and attachments" }
)
model NasaOtherProjectInformation {
  civilService: CivilService;
  historicImpact: HistoricImpact;
  projectInternationalParticipation: InternationalParticipation;

  /** 4. Some NASA programs require that additional information be provided on a form template. NASA program-specific forms are found in the Application Instructions package that can be downloaded from grants.gov. The README file in that package provides reference documents for use when applying for NASA funding opportunities via Grants.gov. Attach a PDF using the template provided by NASA, if applicable. */
  @UI.label("Program Specific Data")
  programSpecificData?: Questions.Types.Attachment;

  /** Select to add attachment(s). The attached file(s) should be in a PDF format. */
  @UI.label("5. Appendices")
  @UI.widget(Rendering.Widget.AttachmentArray)
  @maxItems(100)
  appendices?: Questions.Types.Attachment[];

  /** Select to add attachment(s). The attached file(s) should be in a PDF format. */
  @UI.label("6. Non-U.S. Organization Letters of Endorsement")
  @UI.widget(Rendering.Widget.AttachmentArray)
  @maxItems(100)
  endorsementLetters?: Questions.Types.Attachment[];

  /** Select to add attachment(s). The attached file(s) should be in a PDF format. */
  @UI.label("7. IRB & ACUC Letters")
  @UI.widget(Rendering.Widget.AttachmentArray)
  @maxItems(100)
  irbAndAcucLetters?: Questions.Types.Attachment[];
}
