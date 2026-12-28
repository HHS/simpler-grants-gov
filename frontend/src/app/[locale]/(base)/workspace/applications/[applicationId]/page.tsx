import { Metadata } from "next";
import TopLevelError from "src/app/[locale]/(base)/error/page";
import ApplicationContainer from "src/app/[locale]/(base)/workspace/applications/[applicationId]/_components/ApplicationContainer";
import { ApplicationHistoryCardProps } from "src/app/[locale]/(base)/workspace/applications/[applicationId]/_components/ApplicationHistoryTable";
import { ApplicationDetailsCardProps } from "src/app/[locale]/(base)/workspace/applications/[applicationId]/_components/InformationCard";
import {
  ApiRequestError,
  ForbiddenError,
  MissingAuthError,
  NetworkError,
  parseErrorStatus,
  UnauthorizedError,
} from "src/errors";
import withFeatureFlag from "src/services/featureFlags/withFeatureFlag";
import {
  getApplicationDetails,
  getApplicationHistory,
  getLatestApplicationSubmission,
} from "src/services/fetch/fetchers/applicationFetcher";
import { getOpportunityDetails } from "src/services/fetch/fetchers/opportunityFetcher";
import { logger } from "src/services/logger/simplerLogger";
import { OpportunityDetail } from "src/types/opportunity/opportunityResponseTypes";

import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import { GridContainer } from "@trussworks/react-uswds";

import Breadcrumbs from "src/components/core/Breadcrumbs";
import { UnauthenticatedMessage } from "src/components/core/UnauthenticatedMessage";
import { UnauthorizedMessage } from "src/components/core/UnauthorizedMessage";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  const meta: Metadata = {
    title: `Application | Simpler.Grants.gov`,
  };
  return meta;
}

interface ApplicationLandingPageProps {
  params: Promise<{ applicationId: string; locale: string }>;
}

async function ApplicationLandingPage({ params }: ApplicationLandingPageProps) {
  const t = await getTranslations("Application");

  const { applicationId } = await params;
  let details = {} as ApplicationDetailsCardProps;
  let historyDetails = [] as ApplicationHistoryCardProps;
  let opportunity = {} as OpportunityDetail;

  try {
    const response = await getApplicationDetails(applicationId);

    if (response.status_code !== 200) {
      logger.error(
        { applicationId, statusCode: response.status_code },
        "Error retrieving application details",
      );
      // TODO #9637
      // eslint-disable-next-line react-hooks/error-boundaries
      return <TopLevelError />;
    }
    details = response.data;
    const opportunityId = response.data.competition.opportunity_id;
    const opportunityResponse = await getOpportunityDetails(
      String(opportunityId),
    );
    if (opportunityResponse.status_code !== 200) {
      logger.error(
        {
          applicationId,
          opportunityId,
          statusCode: opportunityResponse.status_code,
        },
        "Error retrieving opportunity details",
      );
      // TODO #9637
      // eslint-disable-next-line react-hooks/error-boundaries
      return <TopLevelError />;
    }
    opportunity = opportunityResponse.data;
  } catch (error) {
    if (
      error instanceof MissingAuthError ||
      error instanceof UnauthorizedError
    ) {
      return <UnauthenticatedMessage />;
    }
    if (error instanceof ForbiddenError) {
      return <UnauthorizedMessage />;
    }
    if (parseErrorStatus(error as ApiRequestError) === 404) {
      logger.error(
        { err: error, applicationId },
        "Error retrieving application details",
      );
      notFound();
    }
    if (!(error instanceof ApiRequestError || error instanceof NetworkError)) {
      logger.error(
        { err: error, applicationId },
        "Error retrieving application details",
      );
    }
    return <TopLevelError />;
  }
  try {
    const historyResponse = await getApplicationHistory(applicationId);
    if (historyResponse.status_code !== 200) {
      logger.error(
        { applicationId, statusCode: historyResponse.status_code },
        "Error retrieving application history details",
      );
    } else {
      historyDetails = historyResponse.data;
    }
  } catch (e) {
    logger.error(
      { err: e, applicationId },
      "Error retrieving application history details",
    );
  }

  const latestApplicationSubmission = await getLatestApplicationSubmission(
    applicationId,
    details.application_status,
  );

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
              title: details.application_name,
            },
          ]}
        />
        <h1 className="margin-top-0 margin-bottom-7">{t("title")}</h1>
        <ApplicationContainer
          applicationDetails={details}
          opportunity={opportunity}
          applicationHistory={historyDetails}
          latestApplicationSubmission={latestApplicationSubmission}
        />
      </GridContainer>
    </>
  );
}

export default withFeatureFlag<ApplicationLandingPageProps, never>(
  ApplicationLandingPage,
  "applyFormPrototypeOff",
  () => redirect("/maintenance"),
);
