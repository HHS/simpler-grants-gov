import "simpler-forms";

import "./form.tsp";

using SimplerForms;

namespace Forms.RRPersonalData;

@UI.layout(PersonalData)
model PersonalDataLayout {
  /** The Federal Government has a continuing commitment to monitor the operation of its review and award processes to identify and address any inequities based on sex, race, ethnicity, or disability of its proposed PDs/PIs and co-PDs/PIs. To gather information needed for this important task, the applicant should submit the requested information for each identified PD/PI and co-PDs/PIs with each proposal. Submission of the requested information is voluntary and is not a precondition of award. However, information not submitted will seriously undermine the statistical validity, and therefore the usefulness, of information received from others. Any individual not wishing to submit some or all the information should check the box provided for this purpose. Upon receipt of the application, this form will be separated from the application. This form will not be duplicated, and it will not be a part of the review process. Data will be confidential. */
  @UI.label("Project Director/Principal Investigator and Co-Project Director(s)/Co-Principal Investigator(s)")
  directors: {
    @UI.field(PersonalData.projectDirector)
    projectDirector: {
      @UI.flatten
      @UI.field(Director.name)
      name: CommonModel.PrefillHelp.Locked.ProjectDirectorNameLayout;
    };

    @UI.field(PersonalData.coProjectDirectors)
    coProjectDirectors: {
      @UI.flatten name: Director.name;
    };
  };
}
