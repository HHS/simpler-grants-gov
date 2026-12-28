import { RR_PERSONAL_DATA_CO_DIRECTORS } from "tests/e2e/apply/fixtures/rr-personal-data-data";
import type { FillFormConfig } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";

export const RR_PERSONAL_DATA_FORM_MATCHER =
  /Research & Related Personal Data/i;

export const RR_PERSONAL_DATA_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: RR_PERSONAL_DATA_FORM_MATCHER,
  omb: { ombNumber: "4040-0001", expirationDate: "01/31/2029" },
  fields: {
    gender: {
      selector: "#project_director--gender",
      type: "dropdown",
      field: "Sex",
      printTestId: "project_director--gender",
    },
    ethnicity: {
      selector: "#project_director--ethnicity",
      type: "dropdown",
      field: "Ethnicity",
      printTestId: "project_director--ethnicity",
    },
    firstName: {
      testId: "project_director--name--first_name",
      type: "text",
      field: "First Name",
    },
    lastName: {
      testId: "project_director--name--last_name",
      type: "text",
      field: "Last Name",
    },
  },
  beforeSave: async (page) => {
    for (const [index, person] of RR_PERSONAL_DATA_CO_DIRECTORS.entries()) {
      await page.getByRole("button", { name: /add another entry/i }).click();
      const prefix = `co_project_directors[${index}]`;
      await page
        .getByTestId(`${prefix}--name--first_name`)
        .fill(person.firstName);
      await page
        .getByTestId(`${prefix}--name--last_name`)
        .fill(person.lastName);
      await page
        .locator(`[id="${prefix}--ethnicity"]`)
        .selectOption({ label: person.ethnicity });
    }
  },
} satisfies FillFormConfig;

export const RR_PERSONAL_DATA_REQUIRED_FIELD_ERRORS = [
  {
    fieldId: "project_director--name--first_name",
    message: "Name First Name is required",
  },
  {
    fieldId: "project_director--name--last_name",
    message: "Name Last Name is required",
  },
];
