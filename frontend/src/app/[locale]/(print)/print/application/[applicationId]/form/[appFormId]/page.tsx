import { Metadata } from "next";
import PrintForm from "src/app/[locale]/(print)/print/application/[applicationId]/form/_components/PrintForm";
import { logger } from "src/services/logger/simplerLogger";
import { addPrintWidgetToFields } from "src/utils/applyForm/applyFormUtils";
import getFormData from "src/utils/getFormData";

import { headers } from "next/headers";

import FormOmbInfo from "src/components/apply-form/FormOmbInfo";
import PrintViewErrorDiagnostics from "src/components/apply-form/PrintViewErrorDiagnostics";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ applicationId: string; appFormId: string; locale: string }>;
}) {
  const { applicationId, appFormId } = await params;
  let title = "";
  const headersList = await headers();
  const internalToken = headersList.get("X-SGG-Internal-Token") ?? undefined;

  if (internalToken) {
    const { data } = await getFormData({
      applicationId,
      appFormId,
      internalToken,
    });

    if (data) {
      const { formName } = data;
      title = formName;
    }
  }

  const meta: Metadata = {
    title,
  };
  return meta;
}

interface FormPageProps {
  params: Promise<{
    appFormId: string;
    applicationId: string;
    locale: string;
    setAttachmentsChanged: (value: boolean) => void;
  }>;
}

/*
  The use case for this page is to allow generating PDF versions of completed application forms
  by Docraptor. Docraptor will not be able to log in as a user to access application information.
  Instead, requests from Docraptor will contain an "internal token" header ("X-SGG-Internal-Token")
  containing an alternate authorization token that can be used to fetch the form data without logging in.
*/

export default async function FormPage({ params }: FormPageProps) {
  const { applicationId, appFormId, setAttachmentsChanged } = await params;
  const headersList = await headers();
  const internalToken = headersList.get("X-SGG-Internal-Token") ?? undefined;

  const { data, error } = await getFormData({
    applicationId,
    appFormId,
    internalToken,
  });

  // Render diagnostics when getFormData fails or returns no form data.
  // PrintForm has not rendered yet, so this does not catch widget/render errors.
  if (error || !data) {
    const applicationFormId = appFormId;
    const errorCategory = error ?? "UnknownError";
    const hasInternalToken = Boolean(internalToken);

    logger.error(
      {
        event: "pdf_rendering_failed",
        application_id: applicationId,
        application_form_id: applicationFormId,
        has_internal_token_header: hasInternalToken,
        error_category: errorCategory,
      },
      "PDF print page rendering failed",
    );

    return (
      <PrintViewErrorDiagnostics
        applicationId={applicationId}
        applicationFormId={applicationFormId}
        errorCategory={errorCategory}
        hasInternalToken={hasInternalToken}
      />
    );
  }

  const {
    applicationResponse,
    formName,
    formSchema,
    formUiSchema,
    jsonFormsUiSchema,
    applicationAttachments,
  } = data;

  const modifiedUiSchema = addPrintWidgetToFields(formUiSchema);

  return (
    <>
      <h1>{formName}</h1>
      <FormOmbInfo
        ombNumber={data.ombNumber}
        expirationDate={data.expirationDate}
      />
      <PrintForm
        savedFormData={applicationResponse}
        formSchema={formSchema}
        uiSchema={modifiedUiSchema}
        jsonFormsUiSchema={jsonFormsUiSchema}
        attachments={applicationAttachments}
        setAttachmentsChanged={setAttachmentsChanged}
      />
    </>
  );
}
