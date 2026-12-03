"use client";

import type { RJSFSchema } from "@rjsf/utils";
import type {
  AttachmentsUploadingCounter,
  FieldListWidgetProps,
} from "src/types/applyForm/types";

import { createContext, useContext } from "react";

/*
  What SGG widgets expect beyond their own props: RJSF's formContext, which the budget and
  attachment widgets read.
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
