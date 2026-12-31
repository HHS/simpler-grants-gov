import { Metadata } from "next";
import TopLevelError from "src/app/[locale]/(base)/error/page";
import ApplyForm from "src/app/[locale]/(base)/workspace/applications/[applicationId]/form/[appFormId]/_components/ApplyForm";
import {
  ApiRequestError,
  MissingAuthError,
  parseErrorStatus,
  UnauthorizedError,
} from "src/errors";
import withFeatureFlag from "src/services/featureFlags/withFeatureFlag";
import { getApplicationDetails } from "src/services/fetch/fetchers/applicationFetcher";
import { logger } from "src/services/logger/simplerLogger";
import {
  buildWarningTree,
  pointerToFieldName,
} from "src/utils/applyForm/applyFormUtils";
import getFormData from "src/utils/getFormData";

import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import { GridContainer } from "@trussworks/react-uswds";

import { includeListWarnings } from "src/components/apply-form/jsonforms/server";
import Breadcrumbs from "src/components/core/Breadcrumbs";
import { UnauthenticatedMessage } from "src/components/core/UnauthenticatedMessage";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ applicationId: string; appFormId: string; locale: string }>;
}) {
  const { applicationId, appFormId } = await params;
  let title = "";
  const { data } = await getFormData({ applicationId, appFormId });

  if (data) {
    const { formName } = data;
    title = `${formName} | Simpler.Grants.gov`;
  } else {
    title = "Application form | Simpler.Grants.gov";
  }
  const meta: Metadata = {
    title,
    description: "Follow instructions to complete this form.",
  };
  return meta;
}

interface formPageProps {
  params: Promise<{ appFormId: string; applicationId: string; locale: string }>;
}

async function FormPage({ params }: formPageProps) {
  const { applicationId, appFormId } = await params;
  const { data, error } = await getFormData({ applicationId, appFormId });
  const t = await getTranslations("Application");

  if (error === "UnauthorizedError") return <UnauthenticatedMessage />;

  let response;
  try {
    response = await getApplicationDetails(applicationId);

    if (response.status_code !== 200) {
      throw new ApiRequestError(
        "API request error",
        "APIRequestError",
        response.status_code,
      );
    }
  } catch (error) {
    if (
      error instanceof MissingAuthError ||
      error instanceof UnauthorizedError
    ) {
      return <UnauthenticatedMessage />;
    }
    if (error instanceof ApiRequestError && parseErrorStatus(error) === 404) {
      notFound();
    }
    logger.error(
      { err: error, applicationId },
      "Error retrieving application details",
    );
    return <TopLevelError />;
  }

  const { application_status } = response.data;

  if (error || !data) {
    if (error === "NotFound") notFound();
    return <TopLevelError />;
  }

  const {
    applicationName,
    applicationAttachments,
    applicationResponse,
    formId,
    formName,
    formSchema,
    conditionalValidationRules,
    formUiSchema,
    jsonFormsUiSchema,
    formValidationWarnings,
    createdAt,
    updatedAt,
  } = data;

  const isBudgetForm =
    formName.includes("SF-424A") || formName.includes("SF-424C");

  const formatted = isBudgetForm
    ? formValidationWarnings?.map((warning) => ({
        ...warning,
        field: pointerToFieldName(warning.field),
      }))
    : formValidationWarnings
      ? buildWarningTree(
          formUiSchema,
          null,
          formValidationWarnings,
          formSchema,
          {
            conditionalValidationRules,
            formData: applicationResponse,
          },
        )
      : [];
  const warnings =
    jsonFormsUiSchema && formValidationWarnings
      ? includeListWarnings(
          formatted ?? [],
          formValidationWarnings,
          formSchema,
          jsonFormsUiSchema,
        )
      : formatted;

  return (
    <>
      <GridContainer>
        <Breadcrumbs
          breadcrumbList={[
            {
              title: t("breadcrumbWorkspace"),
              path: `/workspace`,
            },
            {
              title: t("breadcrumbApplications"),
              path: `/workspace/applications`,
            },
            {
              title: applicationName,
              path: `/workspace/applications/${applicationId}`,
            },
            {
              title: formName,
            },
          ]}
        />
        <h1 className="margin-top-0">{formName}</h1>
        <ApplyForm
          applicationId={applicationId}
          validationWarnings={warnings ?? null}
          savedFormData={applicationResponse}
          formSchema={formSchema}
          uiSchema={formUiSchema}
          jsonFormsUiSchema={jsonFormsUiSchema}
          formId={formId}
          ombNumber={data.ombNumber}
          expirationDate={data.expirationDate}
          attachments={applicationAttachments}
          isBudgetForm={isBudgetForm}
          applicationStatus={application_status}
          createdAt={createdAt}
          updatedAt={updatedAt}
        />
      </GridContainer>
    </>
  );
}

export default withFeatureFlag<formPageProps, never>(
  FormPage,
  "applyFormPrototypeOff",
  () => redirect("/maintenance"),
);
