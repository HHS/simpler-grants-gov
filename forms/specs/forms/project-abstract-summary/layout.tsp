import "simpler-forms";
import "./form.tsp";

using SimplerForms;

namespace Forms.ProjectAbstractSummary;

@UI.layout(ProjectAbstractSummary)
model ProjectAbstractSummaryLayout {
  /**
   * This Project Abstract Summary form must be submitted or the application will be considered incomplete. Ensure the Project Abstract field succinctly describes the project in plain language that the public can understand and use without the full proposal. Use 4,000 characters or less. Do not include personally identifiable, sensitive or proprietary information. Refer to Agency instructions for any additional Project Abstract field requirements. If the application is funded, your project abstract information (as submitted) will be made available to public websites and/or databases including USAspending.gov.
   */
  @UI.label("1. Project Abstract Summary")
  section1: {
    fundingOpportunityNumber: ProjectAbstractSummary.fundingOpportunityNumber;
    assistanceListingNumber: ProjectAbstractSummary.assistanceListingNumber;
    applicantName: ProjectAbstractSummary.applicantName;
    projectTitle: ProjectAbstractSummary.projectTitle;
    projectAbstract: ProjectAbstractSummary.projectAbstract;
  };

  /**
   * The Paperwork Reduction Act of 1995:
   *
   * Public reporting burden for this collection of information is estimated to average 0.5 hours per response, including the time for reviewing instructions, gathering and maintaining the data needed, and reviewing the collection of information. An agency may not conduct or sponsor, and a person is not required to respond to, a collection of information unless it displays a currently valid OMB number.
   */
  @UI.label("Burden Statement")
  burdenStatement: {};
}
