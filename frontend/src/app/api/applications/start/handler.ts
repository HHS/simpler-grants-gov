import { ApiRequestError, MissingAuthError, readError } from "src/errors";
import { handleStartApplication } from "src/services/fetch/fetchers/applicationFetcher";

export const startApplicationHandler = async (request: Request) => {
  try {
    const { competitionId, applicationName, organization } =
      (await request.json()) as {
        competitionId: string;
        applicationName: string;
        organization?: string;
      };

    const response = await handleStartApplication(
      applicationName,
      competitionId,
      organization,
    );

    if (!response || response.status_code !== 200) {
      throw new ApiRequestError(
        `Error starting application: ${response.message}`,
        "APIRequestError",
        response.status_code,
      );
    }
    return Response.json({
      message: "Application start success",
      applicationId: response?.data?.application_id,
    });
  } catch (error) {
    const defaultStatus = error instanceof MissingAuthError ? 401 : 500;
    const { status, message } = readError(error as Error, defaultStatus);
    return Response.json(
      {
        message: `Error attempting to start application: ${message}`,
      },
      { status },
    );
  }
};
