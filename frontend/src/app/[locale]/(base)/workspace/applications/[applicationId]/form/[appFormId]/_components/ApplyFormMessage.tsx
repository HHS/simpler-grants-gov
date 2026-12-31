import { FormattedFormValidationWarning } from "src/types/applyForm/types";

import { useTranslations } from "next-intl";
import { Alert, AlertHeading, AlertText } from "@trussworks/react-uswds";

const getWarningKey = (warning: FormattedFormValidationWarning): string => {
  return `${warning.htmlField ?? warning.field ?? warning.definition}-${warning.message}`;
};

/**
 * Builds summary link text for validation warnings.
 *
 * For repeatable FieldList inputs, multiple rows can contain the same child
 * field name (for example, multiple `first_name` fields). In those cases,
 * the base formatted message alone is not specific enough in the summary.
 *
 * When the warning points to a row-specific FieldList input, we append:
 * - the FieldList label
 * - the 1-based entry number derived from the rendered html field id
 *
 * Example:
 *   "First Name is required"
 *
 * becomes:
 *   "First Name is required (Contact People, Entry 2)"
 */
export const getWarningLinkText = (
  warning: FormattedFormValidationWarning,
): string => {
  const baseText = warning.formatted ?? warning.message;
  // The current input id includes each row, even after a deletion.
  const entries = Array.from(
    warning.htmlField?.matchAll(/\[(\d+)\](?=--|$)/g) ?? [],
    ([, index]) => Number(index) + 1,
  );
  if (!entries.length) return baseText;

  const entryNumber = entries.join(", nested entry ");
  const fieldListLabel = warning.fieldListLabel;
  const requiredMatch = baseText.match(/^(.*)\s+is required$/i);

  if (fieldListLabel && requiredMatch) {
    const fieldName = requiredMatch[1];

    return `${fieldName} in ${fieldListLabel}, Entry ${entryNumber} is required`;
  }

  if (fieldListLabel) {
    return `${baseText} (${fieldListLabel}, Entry ${entryNumber})`;
  }

  return `${baseText} (Entry ${entryNumber})`;
};

// Skip inputs that are out of the tab order, like the hidden select inside a USWDS combo box.
const FIELD_INPUT = ["input:not([type=hidden])", "select", "textarea"]
  .map((tag) => `${tag}:not([disabled]):not([tabindex="-1"])`)
  .join(", ");

/**
 * Return the element to focus for a field's error link: the element itself if it can take
 * focus, or else its checked radio or first input. A radio group's id is on its wrapper,
 * which can't take focus, so a label click doesn't focus the whole group.
 */
const focusTarget = (element: HTMLElement): HTMLElement =>
  element.matches(`${FIELD_INPUT}, [tabindex], a[href], button`)
    ? element
    : (element.querySelector<HTMLElement>("input[type=radio]:checked") ??
      element.querySelector<HTMLElement>(FIELD_INPUT) ??
      element);

export const ApplyFormMessage = ({
  error,
  validationWarnings,
  saved,
  isBudgetForm = false,
}: {
  error: boolean;
  validationWarnings: FormattedFormValidationWarning[] | null;
  saved: boolean;
  isBudgetForm?: boolean;
}) => {
  const t = useTranslations("Application.applyForm");
  const errorMessage = t.rich("errorMessage", {
    "email-link": (content) => (
      <a href="mailto:simpler@grants.gov">{content}</a>
    ),
    p: (content) => <p>{content}</p>,
  });

  const uniqueValidationWarnings = validationWarnings
    ? Array.from(
        new Map(
          validationWarnings.map((warning) => [
            getWarningKey(warning),
            warning,
          ]),
        ).values(),
      )
    : null;

  if (!saved) {
    return <></>;
  } else if (error) {
    return (
      <Alert type="error" validation>
        <AlertHeading level="h2">{t("errorTitle")}</AlertHeading>
        {errorMessage}
      </Alert>
    );
  } else if (uniqueValidationWarnings && uniqueValidationWarnings.length > 0) {
    return (
      <Alert
        // Added data-testid to ensure success and warning alerts are detectable in tests
        data-testid="alert"
        type="warning"
        validation
      >
        <AlertHeading level="h2">{t("savedTitle")}</AlertHeading>
        {t("validationMessage")}
        <ul>
          {uniqueValidationWarnings.map((warning) => {
            const targetId = isBudgetForm
              ? warning.field
              : warning.htmlField || warning.field;
            const link = (
              <a
                href={`#${targetId}`}
                onClick={(event) => {
                  if (!targetId) return;
                  const targetElement = document.getElementById(targetId);
                  if (targetElement) {
                    event.preventDefault();
                    focusTarget(targetElement).focus();
                    window.location.hash = `#${targetId}`;
                  }
                }}
              >
                {isBudgetForm ? warning.message : getWarningLinkText(warning)}
              </a>
            );
            return <li key={getWarningKey(warning)}>{link}</li>;
          })}
        </ul>
      </Alert>
    );
  } else {
    return (
      // Added data-testid to ensure success and warning alerts are detectable in tests
      <Alert data-testid="alert" type="success">
        <AlertHeading level="h3">{t("savedTitle")}</AlertHeading>
        <AlertText>{t("savedMessage")}</AlertText>
      </Alert>
    );
  }
};
