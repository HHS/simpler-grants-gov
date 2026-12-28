import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/types/attachment.tsp";
import "#questions/types/yes-no.tsp";

import "./examples.tsp";
import "./fragments.tsp";

using SimplerForms;

namespace Forms.ResearchAndRelatedOtherProjectInformation;

alias Form = ResearchAndRelatedOtherProjectInformation;

@Sgg.sync(#{
  instructions: "d204fd7f-0a5c-4353-aba0-51eba607e63f",
  xml: "mapping",
})
@Meta.form(#{
  id: "research-and-related-other-project-information",
  formName: "Research And Related Other Project Information",
})
@GrantsGov.form(#{
  legacyFormId: 619,
  shortFormName: "RR_OtherProjectInfo_1_4",
  formVersion: "1.4",
  agencyCode: "SGG",
  ombNumber: "4040-0001",
  expirationDate: "2029-01-31",
})
@example(
  Examples.completedOversightReviews,
  #{ title: "Completed oversight reviews" }
)
@example(Examples.exemptResearch, #{ title: "Exempt research" })
@example(Examples.preApplication, #{ title: "Pre-application" })
model ResearchAndRelatedOtherProjectInformation {
  humanSubjects: HumanSubjects;
  vertebrateAnimals: AnimalUse;

  /** Patentable ideas, trade secrets, privileged or confidential commercial or financial information, disclosure of which may harm the applicant, should be included in applications only when such information is necessary to convey an understanding of the proposed project. If the application includes such information, check yes and clearly mark each line or paragraph on the pages containing the proprietary/privileged information with a legend similar to: "The following contains proprietary/privileged information that (name of applicant) requests not be released to persons outside the Government, except for purposes of review and evaluation." This field is required. */
  @UI.label("3. Is proprietary/privileged information included in the application?")
  proprietaryInformationIncluded: Questions.Types.YesNo;

  environmentalImpact: EnvironmentalImpact;
  historicSite: HistoricSite;
  internationalActivities: InternationalActivities;

  /** The Project Summary must contain a summary of the proposed activity suitable for dissemination to the public. It should be a self-contained description of the project and should contain a statement of objectives and methods to be employed. It should be informative to other persons working in the same or related fields and insofar as possible understandable to a scientifically or technically literate lay reader. This Summary must not include any proprietary/confidential information. */
  @UI.label("7. Project Summary/Abstract")
  @UI.widget(Rendering.Widget.Attachment)
  projectSummaryAbstract?: Questions.Types.Attachment;

  /** Provide Project Narrative in accordance with the announcement and/or agency-specific instructions. */
  @UI.label("8. Project Narrative")
  @UI.widget(Rendering.Widget.Attachment)
  projectNarrative?: Questions.Types.Attachment;

  /** Provide a bibliography of any references cited in the Project Narrative. Each reference must include the names of all authors (in the same sequence in which they appear in the publication), the article and journal title, book title, volume number, page numbers, and year of publication. Include only bibliographic citations. Applicants should be especially careful to follow scholarly practices in providing citations for source materials relied upon when preparing any section of the application. */
  @UI.label("9. Bibliography & References Cited")
  @UI.widget(Rendering.Widget.Attachment)
  bibliographyReferencesCited?: Questions.Types.Attachment;

  /** This information is used to assess the capability of the organizational resources available to perform the effort proposed. Identify the facilities to be used (Laboratory, Animal, Computer, Office, Clinical and Other). If appropriate, indicate their capacities, pertinent capabilities, relative proximity and extent of availability to the project. Describe only those resources that are directly applicable to the proposed work. Provide any information describing the Other Resources available to the project (e.g., machine shop, electronic shop) and the extent to which they would be available to the project. */
  @UI.label("10. Facilities & Other Resources")
  @UI.widget(Rendering.Widget.Attachment)
  facilitiesOtherResources?: Questions.Types.Attachment;

  /** List major items of equipment already available for this project and, if appropriate identify location and pertinent capabilities. */
  @UI.label("11. Equipment")
  @UI.widget(Rendering.Widget.Attachment)
  equipment?: Questions.Types.Attachment;

  /** Attach a file to provide any other project information not provided above or in accordance with the announcement and/or agency-specific instruction. */
  @UI.label("12. Other Attachments")
  @UI.widget(Rendering.Widget.AttachmentArray)
  @maxItems(100)
  otherAttachments?: Questions.Types.Attachment[];
}
