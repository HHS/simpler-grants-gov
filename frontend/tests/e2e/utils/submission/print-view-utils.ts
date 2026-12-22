import { expect, type Page } from "@playwright/test";
import { verifyFormOmb } from "tests/e2e/utils/forms/verify-form-omb-utils";

import type {
  FilledFormEntry,
  ResolvedPrintViewForm,
} from "./opportunity-print-view.types";

/**
 * Converts a workspace application form URL to its corresponding print view URL.
 *
 * Workspace URL format:  /workspace/applications/{applicationId}/form/{appFormId}
 * Print URL format:      /print/application/{applicationId}/form/{appFormId}
 *
 * @throws if formUrl does not contain the expected /workspace/applications/ segment
 */
export function buildPrintUrl(formUrl: string): string {
  if (!/\/workspace\/applications\//.test(formUrl)) {
    throw new Error(
      `buildPrintUrl: "${formUrl}" does not match the expected workspace application form URL pattern (/workspace/applications/{id}/form/{id}); cannot derive a print view URL.`,
    );
  }
  return formUrl.replace(/\/workspace\/applications\//, "/print/application/");
}

/**
 * Navigates to a pre-built print view URL and waits for the page to settle.
 *
 * Call `buildPrintUrl(formUrl)` first to derive the print URL from a workspace
 * form URL captured before submission.
 *
 * The print view is fully client-rendered after navigation, and WebKit is
 * slower at both network event processing and DOM rendering (same
 * observation already documented in submit-application-utils.ts) - a fixed
 * 3s wait that's enough on Chrome may not be on WebKit. This was the prime
 * suspect for the "widespread webkit flakiness" that led to skipWebkit()
 * being added to these specs; this makes the wait match the browser instead
 * of guessing one number for all of them.
 *
 * @param page     - The Playwright page object.
 * @param printUrl - The print view URL (already transformed via buildPrintUrl).
 * @param waitMs   - Extra ms to wait after load for client-side rendering.
 *                   Defaults to a browser-aware value (3000 on Chrome/Mobile
 *                   Chrome, 9000 on WebKit/Firefox) - pass an explicit value
 *                   to override.
 */
export async function navigateToPrintView(
  page: Page,
  printUrl: string,
  waitMs?: number,
): Promise<void> {
  await page.goto(printUrl);
  await page.waitForLoadState("domcontentloaded");

  const browserType = page.context().browser()?.browserType().name();
  const isSlowBrowser = browserType === "webkit" || browserType === "firefox";
  const resolvedWaitMs = waitMs ?? (isSlowBrowser ? 9000 : 3000);

  if (resolvedWaitMs > 0) {
    await page.waitForTimeout(resolvedWaitMs);
  }
  await expect(page).toHaveURL(printUrl);
}

/**
 * Verifies that a print view page is read-only by checking for no visible enabled editable controls.
 * This ensures the page is truly in print view mode, not edit mode.
 *
 * @param page - The Playwright page object
 * @param skipCheck - Optional flag to skip the editable control check (for forms with custom table rendering)
 *
 * @throws if any visible input or textarea elements are enabled (not disabled/readonly)
 */
export async function assertPrintViewIsReadOnly(
  page: Page,
  skipCheck: boolean = false,
): Promise<void> {
  const printViewWrapper = page.locator(".apply-form-print-preview");
  await expect(printViewWrapper).toBeVisible();

  if (!skipCheck) {
    // Check for inputs/textareas that are not disabled and not readonly
    // This is more robust than checking for count=0 as there may be hidden UI elements on some mobile browsers
    const visibleEditableInputs = printViewWrapper.locator(
      "input:visible:not([disabled]):not([readonly])",
    );
    const visibleEditableTextareas = printViewWrapper.locator(
      "textarea:visible:not([disabled]):not([readonly])",
    );
    await expect(visibleEditableInputs).toHaveCount(0);
    await expect(visibleEditableTextareas).toHaveCount(0);
  }
}

/**
 * Truncates a suffix to its last 6 digits, keeping dynamic values within
 * field max lengths defined in the form JSON schema.
 * Use this in form builders for fields that have tight character limits.
 */
export function toHappyPathSuffix(suffix: number): string {
  return String(suffix).slice(-6);
}

/**
 * Truncates a string to fit within a field's maxLength, preserving the suffix.
 * If the full value fits, it is returned unchanged.
 */
function truncateToMaxLength(value: string, maxLength: number): string {
  return value.length <= maxLength ? value : value.slice(0, maxLength);
}

/**
 * Builds unique happy-path test data for the given form's user-entered fields.
 * Each generated value is truncated to respect the field's maxLength if defined.
 * The timestamp suffix prevents collisions across concurrent test runs.
 *
 * Keys in the returned Record match the fill-data field keys
 * so the spec can resolve print testIds generically.
 *
 * @param form   - The ResolvedPrintViewForm containing buildTestData and formConfig.
 * @param suffix - A numeric suffix appended to each value (e.g. Date.now()).
 */
export function buildHappyPathTestData(
  form: ResolvedPrintViewForm,
  suffix: number,
): Record<string, string> {
  const rawData = form.buildTestData(suffix);

  // Completeness check: every non-attachment, non-conditional, user-entered field
  // in the form definition must have a value in the test data. User-entered fields
  // have either testId or selector defined; display-only fields (e.g., post-populated
  // signature/date) have only printTestId and are skipped.
  // This ensures the builder stays in sync with field definition changes automatically
  // - no manual list to maintain.
  // Skip prefilled fields: prefill fills them from a cover sheet and locks them.
  // Skip skippedFields. Specs leave those optional answers out on purpose.
  const missingKeys = Object.entries(form.formConfig.fields)
    .filter(
      ([key, def]) =>
        def.type !== "file" &&
        !def.dependsOn &&
        (def.testId || def.selector) && // Only check user-entered fields
        !form.prefilledFields?.includes(key) &&
        !form.skippedFields?.includes(key) &&
        rawData[key] === undefined,
    )
    .map(([key, def]) => `${key} (${def.field})`);

  if (missingKeys.length > 0) {
    throw new Error(
      `Happy-path test data builder is missing values for: ${missingKeys.join(", ")}.`,
    );
  }

  // Truncate each value to its field's maxLength to prevent validation failures.
  return Object.fromEntries(
    Object.entries(rawData).map(([key, value]) => {
      const maxLength = form.formConfig.fields[key]?.maxLength;
      return [
        key,
        maxLength !== undefined ? truncateToMaxLength(value, maxLength) : value,
      ];
    }),
  );
}

/**
 * Validates that a form field on the print view contains the expected value.
 * Handles both input elements (checks value attribute) and other elements (checks visible text).
 *
 * For input elements: Uses toHaveValue() to check the value attribute
 * For other elements (divs, spans, etc.): Uses toContainText() to check visible text
 *
 * @param page          - The Playwright page object.
 * @param testId        - The test ID of the field to validate.
 * @param expectedValue - The expected value to find.
 */
export async function validatePrintViewField(
  page: Page,
  testId: string,
  expectedValue: string,
): Promise<void> {
  const locator = page.getByTestId(testId);
  await expect(locator).toBeVisible();

  // For input elements, check the value attribute; for other elements, check visible text
  const elementType = await locator.evaluate((el) => el.tagName.toLowerCase());
  if (elementType === "input") {
    await expect(locator).toHaveValue(expectedValue);
  } else {
    await expect(locator).toContainText(expectedValue);
  }
}

/**
 * Validates that an uploaded attachment filename appears in a print view section.
 * Used for file upload fields where filenames render inside a section locator
 * rather than a testId element.
 *
 * Shared across specs that include file attachment fields (e.g. Attachment Form, SF-424).
 *
 * @param page - Playwright page
 * @param sectionId - The HTML id of the section element (e.g. "form-section-attachment1")
 * @param filePath - The full file path from testData; the filename is extracted and asserted
 */
export async function validateAttachmentPrintViewSection(
  page: Page,
  sectionId: string,
  filePath: string,
): Promise<void> {
  const fileName = filePath.split(/[/\\]/).pop() ?? filePath;
  const section = page.locator(`#${sectionId}`);

  await expect(section).toBeVisible();
  // Match the attachment's list item only: a section's description can contain a list too.
  await expect(
    section.getByRole("listitem").filter({ hasText: fileName }),
  ).toBeVisible({ timeout: 15000 });
  await expect(section).toContainText(fileName);
}

/**
 * Validates all forms in the filledForms array against their print views.
 * This is the standard validation pattern used across all submission-printview specs.
 *
 * Validations include:
 * 1. Print view wrapper exists (indicates read-only print layout, not editable form)
 * 2. No visible editable controls (inputs, textareas) to ensure read-only state
 * 3. Form title is visible in h1 heading
 * 4. Optional: Section heading (from fieldset) if expectedSectionHeading provided
 * 5. Pre-populated fields (API-injected from opportunity)
 * 6. User-entered fields using their testIds/printTestIds
 *
 * @param page       - The Playwright page object
 * @param filledForms - Array of FilledFormEntry objects from the spec
 */
export async function validateAllPrintViews(
  page: Page,
  filledForms: FilledFormEntry[],
  skipEditableCheckForFormKeys?: string[],
): Promise<void> {
  for (const {
    testData,
    printUrl,
    expectedPrepopulatedFields,
    userEnteredFieldTestIds,
    formConfig,
    expectedSectionHeading,
    formKey,
  } of filledForms) {
    await navigateToPrintView(page, printUrl);

    // Verify print view is read-only before validating content
    const shouldSkipEditableCheck =
      skipEditableCheckForFormKeys &&
      skipEditableCheckForFormKeys.includes(formKey);
    await assertPrintViewIsReadOnly(page, shouldSkipEditableCheck);

    // Form title heading is visible
    await expect(page.locator("h1")).toContainText(formConfig.formName);

    await verifyFormOmb(page, formConfig.omb);

    // Optional: Section heading (e.g., from fieldset) contains expected text
    // Use first heading within fieldset to avoid strict mode violation with multiple headings
    // Handle case-insensitive matching for string values, exact matching for RegExp
    if (expectedSectionHeading) {
      const headingElement = page
        .getByTestId("fieldset")
        .getByRole("heading")
        .first();

      if (typeof expectedSectionHeading === "string") {
        // Case-insensitive match for strings
        await expect(headingElement).toContainText(
          new RegExp(expectedSectionHeading, "i"),
        );
      } else {
        // Exact RegExp match
        await expect(headingElement).toContainText(expectedSectionHeading);
      }
    }

    // Pre-populated fields (API-injected from opportunity record)
    for (const [testId, expectedValue] of Object.entries(
      expectedPrepopulatedFields,
    )) {
      const locator = page.getByTestId(testId);
      await expect(locator).toBeVisible();

      // For input elements, check the value attribute; for other elements, check visible text
      const elementType = await locator.evaluate((el) =>
        el.tagName.toLowerCase(),
      );
      if (elementType === "input") {
        await expect(locator).toHaveValue(expectedValue);
      } else {
        await expect(locator).toContainText(expectedValue);
      }
    }

    // User-entered fields - uses formConfig.fields (printTestId ?? testId)
    for (const [dataKey, testId] of Object.entries(userEnteredFieldTestIds)) {
      if (testData[dataKey] === undefined) continue;
      await validatePrintViewField(page, testId, testData[dataKey]);
    }
  }
}
