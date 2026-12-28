import path from "path";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";

export const buildNasaOtherProjectInformationHappyPathTestData = (
  suffix: number,
): Record<string, string> => ({
  civilService: "Yes",
  fiscalYear: "2021",
  fullTimeEquivalents: "0",
  historicImpact: "Yes",
  historicExplanation:
    "The project team will consult with the site owner before starting fieldwork.",
  internationalParticipation: "Yes",
  roles: "Equipment",
  internationalExplanation: `A Canadian university will lend equipment for project ${suffix}.`,
  programSpecificData: path.resolve(
    __dirname,
    "../../test-upload-files/sample-upload-kb.pdf",
  ),
});

export const NASA_OTHER_PROJECT_INFORMATION_OPPORTUNITY_DATA: PrintViewFormData =
  {
    opportunityId: "463a781d-99c5-40e8-aa6a-ab9422278d43",
    opportunityNumber: "E2E-NASAOPIG-ORG-IND-01",
    formKey: "nasaOtherProjectInformationGenerated",
    expectedPrepopulatedFields: {},
    buildTestData: buildNasaOtherProjectInformationHappyPathTestData,
  };
