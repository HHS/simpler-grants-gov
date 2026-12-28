import type { FillFormConfig } from "tests/e2e/utils/common/types";
import type { SubmissionFieldMap } from "tests/e2e/utils/submission/submission-field-utils";

/**
 * Per-form print view configuration, exported from each form's data file.
 * Contains all opportunity metadata and expected prepopulated field values
 * so that all form-specific data lives in one place.
 *
 * Add one of these exports to the form's fill-data file when introducing a new
 * print-view-testable form, then register it in load-opportunity-config.ts.
 */
export interface PrintViewFormData {
  opportunityId: string;
  opportunityNumber: string;
  formKey: string;
  /** Values may be exact strings or RegExp for format-only validation. */
  expectedPrepopulatedFields: Record<string, string | RegExp>;
  /**
   * Form-specific happy-path test data builder.
   * Lives in the form's data fixture file alongside the opportunity metadata.
   * Called by buildHappyPathTestData() in print-view-utils.ts.
   */
  buildTestData: (suffix: number) => Record<string, string>;
  /**
   * Optional: field key -> GrantApplication.xml element, used by the submission
   * zip spec. Keys match fill-data / expectedPrepopulatedFields keys, or system
   * post-populated fields (e.g. signature) supplied by the spec at runtime.
   */
  submissionFields?: SubmissionFieldMap;
  /** First section heading in the print view. Specs default to the form name. */
  expectedSectionHeading?: string;
  /** Fill-data keys that prefill fills from a cover sheet and locks, so specs leave them out. */
  prefilledFields?: string[];
  /** Fill-data keys for optional answers that specs leave out to save time. */
  skippedFields?: string[];
}

// Resolved form returned by the loader after mapping formKey -> FillFormConfig
export interface ResolvedPrintViewForm {
  formKey: string;
  formConfig: FillFormConfig;
  /** Form-specific happy-path builder, passed through from PrintViewFormData. */
  buildTestData: (suffix: number) => Record<string, string>;
  /** String values are exact matches; RegExp values validate format only. */
  expectedPrepopulatedFields: Record<string, string | RegExp>;
  /**
   * Maps fill-data key -> print view testId.
   * Derived from formConfig.fields using printTestId ?? testId.
   * Only includes fields that have at least one testId defined.
   */
  userEnteredFieldTestIds: Record<string, string>;
  /** Passed through from PrintViewFormData for the submission zip spec. */
  submissionFields?: SubmissionFieldMap;
  /** First section heading in the print view. Specs default to the form name. */
  expectedSectionHeading?: string;
  /** Fill-data keys that prefill fills from a cover sheet and locks, so specs leave them out. */
  prefilledFields?: string[];
  /** Fill-data keys for optional answers that specs leave out to save time. */
  skippedFields?: string[];
}

// Resolved opportunity config returned by loadOpportunityConfig()
export interface ResolvedPrintViewOpportunityConfig {
  opportunityId: string;
  opportunityNumber: string;
  opportunityUrl: string;
  forms: ResolvedPrintViewForm[];
}

// Shape of each entry collected during the form-filling loop in the spec
export interface FilledFormEntry {
  formKey: string;
  formConfig: FillFormConfig;
  testData: Record<string, string>;
  printUrl: string;
  /** String values are exact matches; RegExp values validate format only. */
  expectedPrepopulatedFields: Record<string, string | RegExp>;
  userEnteredFieldTestIds: Record<string, string>;
  /** Optional: expected section heading text (e.g. from fieldset) for specs that validate it */
  expectedSectionHeading?: string | RegExp;
}
