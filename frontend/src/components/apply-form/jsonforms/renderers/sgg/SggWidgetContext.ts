"use client";

import type { RJSFSchema } from "@rjsf/utils";
import type {
  AttachmentsUploadingCounter,
  FieldListWidgetProps,
  FormattedFormValidationWarning,
} from "src/types/applyForm/types";

import { createContext, useContext } from "react";

/*
  What SGG widgets expect beyond their own props: RJSF's formContext, which budget widgets
  and the field list read, and the page's whole warnings list, which the field list matches
  to its entries itself.
*/

/** The formContext the page builds for SGG widgets. */
export type SggFormContext = {
  rootSchema: RJSFSchema;
  rootFormData: unknown;
  widgetSupport?: NonNullable<
    FieldListWidgetProps["formContext"]
  >["widgetSupport"] & {
    attachmentsUploadingCounter?: AttachmentsUploadingCounter;
  };
};

export type SggWidgetContextValue = {
  formContext: SggFormContext;
  warnings: FormattedFormValidationWarning[];
  isFormLocked: boolean;
};

export const SggWidgetContext = createContext<SggWidgetContextValue | null>(
  null,
);

export const useSggWidgetContext = (): SggWidgetContextValue => {
  const value = useContext(SggWidgetContext);
  if (!value) {
    throw new Error("SGG widgets must be rendered inside JsonFormsFields");
  }
  return value;
};
