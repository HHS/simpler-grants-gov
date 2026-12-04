"use client";

import { RJSFSchema } from "@rjsf/utils";
import { AttachmentsProvider } from "src/hooks/ApplicationAttachments";
import { UiSchema } from "src/types/applyForm/types";
import { Attachment } from "src/types/attachmentTypes";

import { FormFields } from "src/components/apply-form/FormFields";
import {
  JsonFormsFields,
  JsonFormsUiSchema,
} from "src/components/apply-form/jsonforms";

export default function PrintForm({
  attachments,
  formSchema,
  savedFormData,
  uiSchema,
  jsonFormsUiSchema,
  setAttachmentsChanged,
}: {
  attachments: Attachment[];
  formSchema: RJSFSchema;
  savedFormData: object;
  uiSchema: UiSchema;
  jsonFormsUiSchema?: JsonFormsUiSchema;
  setAttachmentsChanged: (value: boolean) => void;
}) {
  return (
    <AttachmentsProvider
      value={{ attachments: attachments ?? [], setAttachmentsChanged }}
    >
      <div className="apply-form-print-preview">
        {jsonFormsUiSchema ? (
          <JsonFormsFields
            schema={formSchema as object}
            uischema={jsonFormsUiSchema}
            data={savedFormData}
            readonly
            config={{ print: true }}
            warnings={[]}
          />
        ) : (
          <FormFields
            errors={null}
            formData={savedFormData}
            schema={formSchema}
            uiSchema={uiSchema}
            formContext={{
              rootFormData: savedFormData,
              rootSchema: formSchema,
            }}
            isFormLocked
          />
        )}
      </div>
    </AttachmentsProvider>
  );
}
