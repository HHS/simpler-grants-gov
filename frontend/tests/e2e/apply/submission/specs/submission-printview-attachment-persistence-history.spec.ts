/**
 * @feature Apply - Attachment Form - Unsaved Upload, Save, and Resubmission Workflow
 * @scenario Validate attachment persistence, abandonment, history, and submission behavior throughout the application lifecycle.
 */

import {
  expect,
  test,
  type Browser,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { ATTACHMENT_OPPORTUNITIES } from "tests/e2e/apply/fixtures/attachment-data";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { verifyVirusScanPassedAndUploaded } from "tests/e2e/utils/forms/file-upload-status-utils";
import { FORM_SPEC_TIMEOUTS } from "tests/e2e/utils/forms/form-spec-timeouts";
import { fillForm } from "tests/e2e/utils/forms/general-forms-filling";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";
import { getApplicationHistoryActivities } from "tests/e2e/utils/submission/application-history-utils";
import { loadOpportunityConfig } from "tests/e2e/utils/submission/load-opportunity-config";
import type { FilledFormEntry } from "tests/e2e/utils/submission/opportunity-print-view.types";
import {
  buildHappyPathTestData,
  buildPrintUrl,
  validateAllPrintViews,
  validateAttachmentPrintViewSection,
} from "tests/e2e/utils/submission/print-view-utils";
import {
  submitApplicationAndVerify,
  verifySubmissionConfirmation,
} from "tests/e2e/utils/submission/submit-application-utils";

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const TAGS = [APPLY_FORMS, FULL_REGRESSION];

const { testOrgLabel } = playwrightEnv;

const applicantScenarios = ATTACHMENT_OPPORTUNITIES.flatMap(
  (opportunity) =>
    [
      {
        scenarioName: "Organization applicant",
        ...opportunity,
        orgLabel: testOrgLabel,
        expectedApplicantAddedActivity: "Organization Added",
      },
      {
        scenarioName: "Individual applicant",
        ...opportunity,
        orgLabel: undefined,
        expectedApplicantAddedActivity: "User added:",
      },
    ] as const,
);

test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

for (const {
  scenarioName,
  orgLabel,
  expectedApplicantAddedActivity,
  variant,
  opportunityNumber,
  sectionHeading,
  firstSection,
  secondSection,
  secondField,
} of applicantScenarios) {
  const opportunityConfig = loadOpportunityConfig(opportunityNumber);
  const attachmentForm = opportunityConfig.forms[0];
  test.describe.serial(`${scenarioName} (${variant})`, () => {
    let browser: Browser;
    let context: BrowserContext;
    let page: Page;
    let applicationUrl: string;
    let formUrl: string;
    let testData: Record<string, string>;

    test.beforeAll(async ({ browser: b }, testInfo: TestInfo) => {
      browser = b;
      context = await browser.newContext();
      page = await context.newPage();

      const isMobile = testInfo.project.name.match(/[Mm]obile/);
      await authenticateE2eUser(page, context, !!isMobile);

      await createApplication(page, opportunityConfig.opportunityUrl, orgLabel);
      applicationUrl = page.url();
      testData = buildHappyPathTestData(attachmentForm, Date.now());
    });

    test.afterAll(async () => {
      await context.close();
    });

    test(
      `${scenarioName} - abandoned attachment upload is not saved`,
      { tag: TAGS },
      async () => {
        test.setTimeout(600_000); // 10-min timeout

        // Wait for the application forms table to be visible before clicking form link
        await expect(
          page.locator(".simpler-application-forms-table").first(),
        ).toBeVisible({ timeout: 30000 });

        // Explicitly wait for the form link to be clickable before clicking
        await page
          .getByTestId("application-form-link")
          .waitFor({ state: "visible", timeout: 15000 });

        await page.getByTestId("application-form-link").click();

        // Wait for form page to load after navigation
        await page.waitForLoadState("domcontentloaded");

        // Wait for the form container to be visible, indicating form has fully rendered
        await page
          .locator(".simpler-apply-form")
          .waitFor({ state: "visible", timeout: 20000 });

        formUrl = page.url();

        // Wait for the attachment upload button to be visible and interactive
        await page
          .getByRole("button", {
            name: attachmentForm.formConfig.fields.att1.field,
            exact: true,
          })
          .waitFor({ state: "visible", timeout: 15000 });

        await page
          .getByRole("button", {
            name: attachmentForm.formConfig.fields.att1.field,
            exact: true,
          })
          .setInputFiles(testData.att1);

        // For attachment form, file elements are at page level (not nested in section)
        // So we pass page as the scope, not a specific form section
        await verifyVirusScanPassedAndUploaded(
          page,
          "sample-upload-kb.pdf",
          page,
          false,
        );

        // Emulate the browser closing: discard this tab's unsaved client state entirely
        // and open a fresh page from the same authenticated context.
        const newPage = await context.newPage();
        await page.close();
        page = newPage;

        await page.goto(applicationUrl);
        await page.waitForLoadState("domcontentloaded");

        // Wait for the application page content to be fully rendered
        await expect(page.getByRole("heading", { name: /Forms/ })).toBeVisible({
          timeout: 20000,
        });

        const activities = await getApplicationHistoryActivities(page);
        expect(activities.some((a) => a.includes("Attachment added"))).toBe(
          false,
        );
        expect(
          activities.some((a) => a.includes(expectedApplicantAddedActivity)),
        ).toBe(true);
        expect(activities.some((a) => a.includes("Application created"))).toBe(
          true,
        );
      },
    );

    test(
      `${scenarioName} - re-uploaded attachment saves and appears in history`,
      { tag: TAGS },
      async ({ page: _ }: { page: Page }, testInfo: TestInfo) => {
        test.setTimeout(600_000); // 10-min timeout

        await fillForm(
          testInfo,
          page,
          attachmentForm.formConfig,
          testData,
          false,
        );
        await verifyFormStatusAfterSave(page, "complete");
        formUrl = page.url();

        await verifyFormStatusOnApplication(
          page,
          "complete",
          attachmentForm.formConfig.formName,
          applicationUrl,
        );

        const activities = await getApplicationHistoryActivities(page);
        expect(
          activities.some((a) =>
            a.includes("Attachment added: sample-upload-kb.pdf"),
          ),
        ).toBe(true);
      },
    );

    test(
      `${scenarioName} - submits and print view reflects the persisted attachment only`,
      { tag: TAGS },
      async () => {
        test.setTimeout(600_000); // 10-min timeout

        await page.goto(applicationUrl);
        await page.waitForLoadState("domcontentloaded");

        // Wait for the application page to be fully loaded before proceeding
        await expect(
          page.locator(".simpler-application-forms-table").first(),
        ).toBeVisible({ timeout: 30000 });

        await submitApplicationAndVerify(page, "success");
        await verifySubmissionConfirmation(page);

        // Navigate back to the application page to ensure fresh history data is fetched
        // from the backend (the submission audit event must be persisted and visible)
        await page.goto(applicationUrl);
        await page.waitForLoadState("domcontentloaded");

        // Wait for the application page to be fully loaded with updated history
        await expect(
          page.locator(".simpler-application-forms-table").first(),
        ).toBeVisible({ timeout: 30000 });

        // Third history checkpoint: confirm submission itself was recorded, and that
        // the attachment activity from the previous test is still present alongside it.
        const postSubmitActivities =
          await getApplicationHistoryActivities(page);
        expect(postSubmitActivities[0]).toContain("Application submitted");
        expect(
          postSubmitActivities.some((a) =>
            a.includes("Attachment added: sample-upload-kb.pdf"),
          ),
        ).toBe(true);

        const printUrl = buildPrintUrl(formUrl);

        const filledForms: FilledFormEntry[] = [
          {
            formKey: attachmentForm.formKey,
            formConfig: attachmentForm.formConfig,
            testData,
            printUrl,
            expectedPrepopulatedFields:
              attachmentForm.expectedPrepopulatedFields,
            userEnteredFieldTestIds: attachmentForm.userEnteredFieldTestIds,
          },
        ];

        // Standard print-view validation (matches submission-printview-attachment.spec.ts):
        // print-view wrapper present, no visible enabled/editable inputs, form title,
        // prepopulated fields, and user-entered fields (attachment fields are excluded
        // here since they have no testId - validated separately below).
        await validateAllPrintViews(page, filledForms);

        // Confirm the full form layout rendered, not just the filled section - the
        // unfilled "Attachment 2" section should still be present.
        await expect(
          page.getByRole("heading", { name: sectionHeading, exact: true }),
        ).toBeVisible();
        await expect(
          page.getByText(secondField, { exact: true }),
        ).toBeVisible();
        await expect(page.locator(`#${secondSection}`)).toContainText(
          secondField,
        );

        // Only the persisted attachment shows up as user-entered content.
        await validateAttachmentPrintViewSection(
          page,
          firstSection,
          testData.att1,
        );
        await expect(page.locator(`#${firstSection}`)).toContainText(
          "sample-upload-kb.pdf",
        );

        // Print view is a static snapshot - no live interactive elements should render.
        await expect(page.getByRole("button")).toHaveCount(0);
        await expect(page.locator('[href*="undefined"]')).toHaveCount(0);
      },
    );
  });
}
