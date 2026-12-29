import { expect, type Page } from "@playwright/test";
import {
  PHS_FELLOWSHIP_PRIOR_SUPPORT,
  PHS_FELLOWSHIP_REGISTRY_NUMBERS,
} from "tests/e2e/apply/fixtures/phs-fellowship-supplemental-form-data";
import type { FillFormConfig } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";

export const PHS_FELLOWSHIP_FORM_MATCHER = /PHS Fellowship Supplemental Form/i;

const file = (id: string, field: string) => ({
  selector: `input[name="${id}-visible"][type="file"]`,
  type: "file" as const,
  field,
});

const radio = (id: string, answer: boolean | string, field: string) => ({
  selector: `input[name="${id}"][value="${answer}"]`,
  printTestId: id,
  type: "radiobutton" as const,
  field,
});

const control = (
  id: string,
  field: string,
  type: "text" | "dropdown" | "checkbox" = "text",
) => ({
  selector: `#${id}`,
  printTestId: id,
  type,
  field,
});

export const PHS_FELLOWSHIP_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: PHS_FELLOWSHIP_FORM_MATCHER,
  omb: { ombNumber: "0925-0001", expirationDate: "12/31/2027" },
  fields: {
    goals: file("goals", "2. Goals, Preparedness, and Potential"),
    training_activities: file(
      "training_activities",
      "3. Training Activities and Timeline",
    ),
    research_project_aims: file(
      "research_project_aims",
      "4. Research Training Project Specific Aims",
    ),
    research_project_strategy: file(
      "research_project_strategy",
      "5. Research Training Project Strategy",
    ),
    responsible_conduct_of_research: file(
      "responsible_conduct_of_research",
      "7. Training in the Responsible Conduct of Research",
    ),
    are_animals_euthanized: radio(
      "are_animals_euthanized",
      true,
      "11. Are vertebrate animals euthanized?",
    ),
    avma_consistent: radio(
      "avma_consistent",
      false,
      "Is method consistent with American Veterinary Medical Association (AVMA) guidelines?",
    ),
    euthanasia_method_description: control(
      "euthanasia_method_description",
      'If "No" to AVMA guidelines, describe method and provide scientific justification',
    ),
    vertebrate_animals: file("vertebrate_animals", "12. Vertebrate Animals"),
    human_stem_cells: radio(
      "human_stem_cells",
      true,
      "Does the proposed project involve human embryonic stem cells?",
    ),
    degree_type: control("degree_type", "Degree", "dropdown"),
    other_degree_type_text: control(
      "other_degree_type_text",
      'If "other", indicate degree type',
    ),
    degree_date: control("degree_date", "Expected Completion Date (MM/YYYY)"),
    field_of_training: control(
      "field_of_training",
      "20. Field of Training for Current Proposal",
      "dropdown",
    ),
    has_nrsa_support: radio(
      "has_nrsa_support",
      true,
      "21. Current or Prior Kirschstein-NRSA Support? If yes, identify current and prior Kirschstein-NRSA support below",
    ),
    concurrent_support: radio(
      "concurrent_support",
      true,
      "22. Applications for Concurrent Support",
    ),
    concurrent_support_description: file(
      "concurrent_support_description",
      "If yes, describe in an attached file",
    ),
    is_us_citizen_or_national: radio(
      "is_us_citizen_or_national",
      false,
      "U.S. Citizen or Non-Citizen National?",
    ),
    non_us_citizenship_status: radio(
      "non_us_citizenship_status",
      "With a Temporary U.S. Visa",
      "Non-U.S.Citizen",
    ),
    permanent_resident_by_award: control(
      "permanent_resident_by_award",
      "Permanent residency by award",
      "checkbox",
    ),
    "tuition--requested": radio(
      "tuition--requested",
      "Funds Requested",
      "25. Tuition and Fees",
    ),
    "tuition--year1": control("tuition--year1", "Tuition and fees, year 1"),
    "tuition--year3": control("tuition--year3", "Tuition and fees, year 3"),
    "childcare--requested": radio(
      "childcare--requested",
      "Funds Requested",
      "26. Childcare Costs",
    ),
    "childcare--year2": control("childcare--year2", "Childcare costs, year 2"),
    appendix: file("appendix", "29. Appendix"),
  },
  beforeSave: async (page) => {
    for (const [index, number] of PHS_FELLOWSHIP_REGISTRY_NUMBERS.entries()) {
      await page
        .locator("#registry_numbers")
        .getByRole("button", { name: /add another entry/i })
        .click();
      await page.getByTestId(`registry_numbers[${index}]`).fill(number);
    }
    const row = page.locator("#prior_support_records");
    await row.getByRole("button", { name: /add another entry/i }).click();
    const support = PHS_FELLOWSHIP_PRIOR_SUPPORT;
    await row.getByLabel("Level").selectOption(support.level);
    await row.getByLabel("Type").selectOption(support.support_type);
    await row.getByLabel("Start Date (if known)").fill(support.start_date);
    await row.getByLabel("End Date (if known)").fill(support.end_date);
    await row.getByLabel("Grant Number (if known)").fill(support.grant_number);
  },
} satisfies FillFormConfig;

// The print view also shows the prefilled answers as disabled controls.
export async function verifyFellowshipPrefill(
  page: Page,
  applicationType: string,
) {
  const type = page.locator("#application_type");
  await expect(type).toBeDisabled();
  await expect(type).toHaveValue(applicationType);
  const animals = page.locator(
    'input[name="vertebrate_animals_used"][value="true"]',
  );
  await expect(animals).toBeDisabled();
  await expect(animals).toBeChecked();
}

const fields = PHS_FELLOWSHIP_FORM_CONFIG.fields;
const required = (fieldId: keyof typeof fields) => ({
  fieldId,
  message: `${fields[fieldId].field.replace("?", "")} is required`,
});

const requiredAttachments = [
  required("goals"),
  required("training_activities"),
  required("research_project_aims"),
  required("research_project_strategy"),
  required("responsible_conduct_of_research"),
];

export const PHS_FELLOWSHIP_REQUIRED_FIELD_ERRORS = [
  ...requiredAttachments,
  {
    fieldId: "vertebrate_animals_used",
    message:
      "Are Vertebrate Animals Used is required. Enter it in the Research And Related Other Project Information.",
  },
  required("human_stem_cells"),
  required("field_of_training"),
  required("has_nrsa_support"),
  required("concurrent_support"),
  required("is_us_citizen_or_national"),
  required("tuition--requested"),
  required("childcare--requested"),
];

export const PHS_FELLOWSHIP_FOLLOW_UP_ERRORS = [
  ...requiredAttachments,
  {
    fieldId: "introduction_to_application",
    message:
      "1. Introduction to Application (for Resubmission applications) is required",
  },
  required("euthanasia_method_description"),
  required("vertebrate_animals"),
  required("other_degree_type_text"),
  required("degree_date"),
  required("concurrent_support_description"),
  required("non_us_citizenship_status"),
];
