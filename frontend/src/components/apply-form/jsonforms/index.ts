/*
  The JSON Forms renderer's public API. Import from here (or server.ts, on the server);
  the folders behind it are private. See README.md.
*/

import type { UISchemaElement } from "@jsonforms/core";

// --------------------------------------------------
// For the page and the print view
// --------------------------------------------------

export { JsonFormsFields, type JsonFormsFieldsProps } from "./JsonFormsFields";
export type { ApiWarning } from "./warnings";

/** A form's UI schema when its `form_renderer` is `"jsonforms"`. */
export type JsonFormsUiSchema = UISchemaElement;

// --------------------------------------------------
// For renderer authors and the form library
// --------------------------------------------------

export {
  defaultRenderers,
  FORM_HEADING_LEVEL,
  FormPage,
  Heading,
  HeadingLevel,
  isFieldRequired,
  MarkdownDescription,
  RANK,
  useFormPage,
  useHeadingLevel,
  uswdsRenderers,
} from "./renderers";
export {
  findUnsupportedControls,
  formOutline,
  sectionId,
  sectionName,
  type FormSection,
} from "./load";
export { expandMissingSections } from "./warnings";

// --------------------------------------------------
// Deprecated: SGG adapters, still used by the page and the form library's preview
// --------------------------------------------------

export {
  sggRenderers,
  SggWidgetContext,
  useSggWidgetContext,
  type SggFormContext,
} from "./renderers";
export {
  controlToNodes,
  convertJsonFormsUiSchema,
  type ConvertedUiSchema,
} from "./load";
