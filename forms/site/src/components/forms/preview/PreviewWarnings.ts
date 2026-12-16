import type { FormattedFormValidationWarning } from "@sgg/frontend/types/applyForm/types";
import { createContext } from "react";

/**
 * The preview's formatted warnings, for the preview's own renderers that match warnings
 * themselves, like the collapsible list.
 */
export const PreviewWarnings = createContext<FormattedFormValidationWarning[]>(
  [],
);
