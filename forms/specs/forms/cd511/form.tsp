import "@typespec/json-schema";
import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#forms/sf424/form.tsp";
import "#forms/sf424-r-r/form.tsp";
import "#forms/sf424-short/form.tsp";
import "#questions/application/index.tsp";
import "#questions/organization/index.tsp";
import "#questions/project/index.tsp";
import "#questions/certification/signer.tsp";

import "./examples.tsp";

using SimplerForms;
using CommonModel;

namespace Forms.CD511;

alias Sources = Population.Sources;
alias Help = PrefillHelp.Editable;
alias CoverSheetOrgName = Path<[
  Sources.common,
  Proposal.applicant,
  Applicant.organization,
  ApplicantOrganization.name
]>;
alias CoverSheetSignerName = Path<[
  Sources.common,
  Proposal.contacts,
  Contacts.authorizedRepresentative,
  Contact.name
]>;
alias CoverSheetSignerTitle = Path<[
  Sources.common,
  Proposal.contacts,
  Contacts.authorizedRepresentative,
  Contact.title
]>;

// Put a read-only rule on each part of the signer's name. A rule on the whole name doesn't reach
// the parts that the layout flattens.
alias Name = Questions.People.PersonName;
alias SignerNamePart<Part extends Reflection.ModelProperty> = Path<[
  Questions.Certifications.Signer.name,
  Part
]>;

// The data only: how an applicant is shown it is `CD511Layout`, in layout.tsp.
/** CD511 Form, Grants.gov version 1.1. */
@Sgg.sync(#{
  instructions: "19378c21-5bc4-4253-aa23-25027daf3f06",
  xml: "mapping",
})
@Meta.form(#{ id: "cd511", formName: "CD511 Form" })
@GrantsGov.form(#{
  legacyFormId: 276,
  shortFormName: "CD511",
  formVersion: "1.1",
  agencyCode: "SGG",
})
@example(Examples.awardNumber, #{ title: "An award number" })
@example(Examples.projectName, #{ title: "A project name" })
// Require Award Number or Project Name with two raw if/then rules, as SGG's existing form
// does: `@Validation.atLeastOneOf` emits a root `anyOf`, which the page can't show on either
// field. Replace with a simpler-forms condition after cq.
@TypeSpec.JsonSchema.extension(
  "allOf",
  #[
    #{
      `if`: #{ not: #{ required: #["award_number"] } },
      then: #{ required: #["project_name"] },
    },
    #{
      `if`: #{ not: #{ required: #["project_name"] } },
      then: #{ required: #["award_number"] },
    }
  ]
)
@Sgg.priority(
  Forms.SF424Regular.SF424,
  Forms.SF424Research.ResearchCover,
  Forms.SF424Short.SF424Short
)
model CD511 {
  @doc(Help.Applicant.name)
  @UI.label("Name of Applicant")
  @UI.readOnly(When<CD511.coverSheetHasOrgName>)
  @Populate.value(CoverSheetOrgName, When<CD511.coverSheetHasOrgName>)
  organizationName: Questions.Organizations.OrgName;

  /** Enter the project award number. Required if Project Name is blank. */
  @UI.label("Award Number")
  awardNumber?: Questions.Applications.FederalAwardId;

  /** Enter the name of the project. Required if Award Number is blank. */
  @UI.label("Project Name")
  projectName?: Questions.Projects.ProjectName;

  @UI.readOnly(SignerNamePart<Name.prefix>, When<CD511.coverSheetHasOrgName>)
  @UI.readOnly(SignerNamePart<Name.firstName>, When<CD511.coverSheetHasOrgName>)
  @UI.readOnly(
    SignerNamePart<Name.middleName>,
    When<CD511.coverSheetHasOrgName>
  )
  @UI.readOnly(SignerNamePart<Name.lastName>, When<CD511.coverSheetHasOrgName>)
  @UI.readOnly(SignerNamePart<Name.suffix>, When<CD511.coverSheetHasOrgName>)
  @Populate.value(
    Questions.Certifications.Signer.name,
    CoverSheetSignerName,
    When<CD511.coverSheetHasOrgName>
  )
  @UI.readOnly(
    Questions.Certifications.Signer.title,
    When<CD511.coverSheetHasOrgName>
  )
  @Populate.value(
    Questions.Certifications.Signer.title,
    CoverSheetSignerTitle,
    When<CD511.coverSheetHasOrgName>
  )
  signer: Questions.Certifications.Signer;

  /** Whether the SF-424, R&R, or Short cover sheet has the applicant's legal name. */
  @Populate.value(Exists<CoverSheetOrgName>)
  coverSheetHasOrgName?: boolean;
}
