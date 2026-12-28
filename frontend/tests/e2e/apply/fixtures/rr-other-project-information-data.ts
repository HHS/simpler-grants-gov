import path from "path";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";

export const buildRROtherProjectInformationHappyPathTestData = (
  suffix: number,
): Record<string, string> => ({
  humanSubjects: "Yes",
  exempt: "No",
  irbPending: "No",
  irbApprovalDate: "2026-09-16",
  humanAssurance: "00012345",
  vertebrateAnimals: "Yes",
  iacucPending: "No",
  iacucApprovalDate: "2026-09-17",
  animalAssurance: "D12345678",
  proprietaryInformation: "No",
  environmentalImpact: "Yes",
  impactExplanation: `Field sampling at site ${suffix}.`,
  assessment: "Yes",
  assessmentExplanation: "Environmental assessment completed.",
  historicSite: "Yes",
  historicExplanation: "A survey at a historic site.",
  internationalActivities: "Yes",
  countries: "Canada",
  internationalExplanation: "Field observations with a Canadian university.",
  otherAttachments: path.resolve(
    __dirname,
    "../../test-upload-files/sample-upload-kb.pdf",
  ),
});

export const RR_OTHER_PROJECT_INFO_GENERATED_OPPORTUNITY_DATA: PrintViewFormData =
  {
    opportunityId: "a1da3b62-046e-5a6c-9125-eb9bfff1d65f",
    opportunityNumber: "E2E-RROPIG-ORG-IND-01",
    formKey: "rrOtherInfoGenerated",
    expectedPrepopulatedFields: {},
    buildTestData: buildRROtherProjectInformationHappyPathTestData,
  };
