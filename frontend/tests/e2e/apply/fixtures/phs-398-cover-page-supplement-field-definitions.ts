import { expect, type Page } from "@playwright/test";
import { PHS_COVER_PAGE_SUPPLEMENT_ENTRIES } from "tests/e2e/apply/fixtures/phs-398-cover-page-supplement-data";
import { SF424_R_R_FORM_CONFIG } from "tests/e2e/apply/fixtures/sf424-r-r-field-definitions";
import type { FillFormConfig } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";

export const PHS_COVER_PAGE_SUPPLEMENT_FORM_MATCHER =
  /PHS 398 Cover Page Supplement/i;

export const SF424_R_R_RENEWAL_FORM_CONFIG = {
  ...SF424_R_R_FORM_CONFIG,
  fields: {
    ...SF424_R_R_FORM_CONFIG.fields,
    "application--application_type": {
      ...SF424_R_R_FORM_CONFIG.fields["application--application_type"],
      selector: 'input[name="application--application_type"][value="Renewal"]',
    },
  },
} satisfies FillFormConfig;

// Print shows every option on these disabled controls. Check which answers are selected.
export async function verifyCoverPagePrefill(page: Page, animalsUsed: boolean) {
  const applicationType = page.locator("#application_type");
  const animalUse = page.locator(
    `input[name="vertebrate_animals_used"][value="${animalsUsed}"]`,
  );
  await expect(applicationType).toHaveValue("Renewal");
  await expect(applicationType).toBeDisabled();
  await expect(animalUse).toBeChecked();
  await expect(animalUse).toBeDisabled();
}

const radio = (id: string, field: string, answer: boolean) => ({
  selector: `input[name="${id}"][value="${answer}"]`,
  printTestId: id,
  type: "radiobutton" as const,
  field,
});

const file = (id: string, field: string) => ({
  selector: `input[name="${id}-visible"][type="file"]`,
  type: "file" as const,
  field,
});

export const PHS_COVER_PAGE_SUPPLEMENT_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: PHS_COVER_PAGE_SUPPLEMENT_FORM_MATCHER,
  omb: { ombNumber: "0925-0001", expirationDate: "12/31/2027" },
  fields: {
    euthanized: radio(
      "vertebrate_animals--euthanized",
      "Are vertebrate animals euthanized?",
      true,
    ),
    avmaConsistent: radio(
      "vertebrate_animals--avma_consistent",
      "Is method consistent with American Veterinary Medical Association (AVMA) guidelines?",
      false,
    ),
    justification: {
      selector: "#vertebrate_animals--method_and_scientific_justification",
      printTestId: "vertebrate_animals--method_and_scientific_justification",
      type: "textarea",
      field:
        'If "No" to AVMA guidelines, describe method and provide scientific justification',
    },
    incomeAnticipated: radio(
      "income_anticipated",
      "Is program income anticipated during the periods for which the grant support is requested?",
      true,
    ),
    humanStemCells: radio(
      "human_stem_cells",
      "Does the proposed project involve human embryonic stem cells?",
      true,
    ),
    fetalTissue: radio(
      "human_fetal_tissue--involved",
      "Does the proposed project involve human fetal tissue obtained from elective abortions?",
      true,
    ),
    complianceAssurance: file(
      "human_fetal_tissue--compliance_assurance",
      'If "yes" then provide the HFT Compliance Assurance',
    ),
    sampleConsent: file(
      "human_fetal_tissue--sample_irb_consent_form",
      'If "yes" then provide the HFT Sample IRB Consent Form',
    ),
    inventions: radio(
      "inventions_and_patents--inventions_and_patents",
      "Inventions and Patents",
      true,
    ),
    previouslyReported: radio(
      "inventions_and_patents--previously_reported",
      "Previously Reported",
      false,
    ),
    investigatorChanged: radio(
      "changes--investigator_changed",
      "Change of Project Director/Principal Investigator",
      true,
    ),
    formerFirstName: {
      testId: "changes--former_investigator--first_name",
      type: "text",
      field: "First Name",
    },
    formerLastName: {
      testId: "changes--former_investigator--last_name",
      type: "text",
      field: "Last Name",
    },
    recipientChanged: radio(
      "changes--recipient_changed",
      "Change of Recipient Organization",
      true,
    ),
    formerOrganization: {
      testId: "changes--former_organization",
      type: "text",
      field: "Name of former organization",
    },
  },
  beforeSave: async (page) => {
    for (const list of ["periods", "registry_numbers"]) {
      await page
        .locator(`#${list}`)
        .getByRole("button", { name: /add another entry/i })
        .click();
    }
    for (const [id, value] of Object.entries(
      PHS_COVER_PAGE_SUPPLEMENT_ENTRIES,
    )) {
      await page.getByTestId(id).fill(value);
    }
  },
} satisfies FillFormConfig;

const required = (fieldId: string, title: string) => ({
  fieldId,
  message: `${title.replace("?", "")} is required`,
});

const fields = PHS_COVER_PAGE_SUPPLEMENT_FORM_CONFIG.fields;
export const PHS_COVER_PAGE_SUPPLEMENT_REQUIRED_FIELD_ERRORS = [
  required(
    fields.incomeAnticipated.printTestId,
    fields.incomeAnticipated.field,
  ),
  required(fields.humanStemCells.printTestId, fields.humanStemCells.field),
  required(
    fields.fetalTissue.printTestId,
    `4. Human Fetal Tissue ${fields.fetalTissue.field}`,
  ),
];

export const PHS_COVER_PAGE_SUPPLEMENT_FOLLOW_UP_ERRORS = [
  required(fields.justification.printTestId, fields.justification.field),
  required(
    "human_fetal_tissue--compliance_assurance",
    fields.complianceAssurance.field,
  ),
  required(
    "human_fetal_tissue--sample_irb_consent_form",
    fields.sampleConsent.field,
  ),
  required(
    fields.previouslyReported.printTestId,
    fields.previouslyReported.field,
  ),
  required(fields.formerOrganization.testId, fields.formerOrganization.field),
];
