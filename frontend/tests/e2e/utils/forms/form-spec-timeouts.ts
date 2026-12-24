/**
 * Action and navigation timeouts for the form and submission specs. Pass to
 * `test.use()` so a stuck click, fill, or page load fails at that step instead
 * of using the test's 10-minute timeout.
 */
export const FORM_SPEC_TIMEOUTS = {
  actionTimeout: 60_000,
  navigationTimeout: 90_000,
};
