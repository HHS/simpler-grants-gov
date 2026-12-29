/*
  Load: what the page needs from a JSON Forms UI schema before the form renders.
*/

export {
  formOutline,
  sectionId,
  sectionName,
  type FormSection,
} from "./formOutline";
export { findUnsupportedControls } from "./unsupportedControls";

/*
  Deprecated: the SGG section/field tree, read by navigation, the warnings summary
  (buildWarningTree) and the UI schema validator. Delete once those read the JSON Forms
  UI schema (formOutline) and the API's warnings directly.
*/

export {
  convertJsonFormsUiSchema,
  type ConvertedUiSchema,
} from "./sgg/convertUiSchema";
export { controlToNodes, SGG_FIELD_WIDGETS } from "./sgg/controlToNodes";
export { dataPathToDefinition } from "./sgg/schemaPointers";
export { includeListWarnings } from "./sgg/includeListWarnings";
