import { FormattedFormValidationWarning } from "src/types/applyForm/types";

/**
 * Re-aligns row-aware FieldList validation warnings after an entry is deleted.
 *
 * Validation warnings are indexed by entry (for example
 * `$.contact_people_test[1].first_name`). When an entry is removed locally,
 * the remaining entries shift indices. This helper:
 *
 * - removes warnings for the deleted entry
 * - shifts warnings for subsequent entries down by one index
 * - leaves earlier entries unchanged
 *
 * This keeps the UI aligned with the current entry state until the next
 * backend validation pass.
 */
export const rebaseFieldListWarningsAfterDelete = ({
  rawErrors,
  fieldListPath,
  deletedEntryIndex,
}: {
  rawErrors?: FormattedFormValidationWarning[] | null;
  fieldListPath: string;
  deletedEntryIndex: number;
}): FormattedFormValidationWarning[] | null => {
  if (!rawErrors?.length) {
    return rawErrors ?? null;
  }

  const list = fieldListPath.replace(/^\$\./, "");
  const prefix = `$.${list}[`;
  const htmlPrefix = list.replaceAll(".", "--") + "[";

  return rawErrors.flatMap((warning) => {
    if (!warning.field.startsWith(prefix)) return [warning];
    const index = warning.field.slice(prefix.length).match(/^(\d+)\](?:\.|$)/);
    if (!index) return [warning];

    const entry = Number(index[1]);
    if (entry === deletedEntryIndex) return [];
    if (entry < deletedEntryIndex) return [warning];

    return [
      {
        ...warning,
        field: warning.field.replace(
          `${prefix}${entry}]`,
          `${prefix}${entry - 1}]`,
        ),
        htmlField: warning.htmlField?.replace(
          `${htmlPrefix}${entry}]`,
          `${htmlPrefix}${entry - 1}]`,
        ),
      },
    ];
  });
};
