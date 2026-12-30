import { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

// Matches "Project Narrative Attachment Form" link/heading on the application page
export const PROJECT_NARRATIVE_ATTACHMENT_FORM_MATCHER =
  /Project Narrative Attachment Form/i;

export const fieldDefinitionsProjectNarrativeAttachment: FormFillFieldDefinitions =
  {
    attachments: {
      selector: 'input[name="attachments-visible"][type="file"]',
      type: "file",
      field: "Project Narrative Files",
    },
  };

export const PROJECT_NARRATIVE_ATTACHMENT_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: "Project Narrative Attachment",
  omb: { ombNumber: null, expirationDate: null },
  fields: fieldDefinitionsProjectNarrativeAttachment,
} as const;

// Errors anchor to the visible file chooser (`attachments-visible`), not the hidden value
// input, so the alert link focuses the control the user acts on.
export const PROJECT_NARRATIVE_ATTACHMENT_REQUIRED_FIELD_ERRORS: FieldError[] =
  [
    {
      fieldId: "attachments-visible",
      message: "Project Narrative Files is required",
    },
  ];
