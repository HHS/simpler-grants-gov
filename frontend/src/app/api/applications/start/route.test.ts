/**
 * @jest-environment node
 */

import { startApplicationHandler } from "src/app/api/applications/start/handler";
import {
  ForbiddenError,
  MissingAuthError,
  UnauthorizedError,
} from "src/errors";

import { NextRequest } from "next/server";

const getSessionMock = jest.fn();

const fakeRequestStartApp = (success = true, method: string) => {
  return {
    json: jest.fn(() => {
      return success
        ? Promise.resolve({
            competitionId: "1",
            applicationName: "Test Application",
          })
        : Promise.resolve({ competitionId: null, applicationName: null });
    }),
    method,
  } as unknown as NextRequest;
};

jest.mock("src/services/auth/session", () => ({
  getSession: (): unknown => getSessionMock(),
}));

const mockPostStartApp = jest.fn((): unknown =>
  Promise.resolve({ status_code: 200, data: { application_id: 5 } }),
);

jest.mock("src/services/fetch/fetchers/applicationFetcher", () => ({
  handleStartApplication: () => mockPostStartApp(),
}));

describe("POST request", () => {
  afterEach(() => jest.clearAllMocks());
  it("starts application", async () => {
    getSessionMock.mockImplementation(() => ({
      token: "fakeToken",
    }));

    const response = await startApplicationHandler(
      fakeRequestStartApp(true, "POST"),
    );

    const json = (await response.json()) as {
      message: string;
      applicationId: string;
    };
    expect(response.status).toBe(200);
    expect(json.applicationId).toBe(5);

    expect(mockPostStartApp).toHaveBeenCalledTimes(1);
    expect(json.message).toBe("Application start success");
  });

  it.each([
    ["missing authentication", new MissingAuthError(), 401],
    ["rejected authentication", new UnauthorizedError("unauthorized"), 401],
    ["forbidden", new ForbiddenError("forbidden"), 403],
    ["unexpected", new Error("unexpected"), 500],
  ])(
    "returns the error status for a %s failure",
    async (_label, startApplicationError, expectedStatus) => {
      mockPostStartApp.mockImplementationOnce(() =>
        Promise.reject(startApplicationError),
      );

      const response = await startApplicationHandler(
        fakeRequestStartApp(true, "POST"),
      );

      const json = (await response.json()) as { message: string };
      expect(response.status).toBe(expectedStatus);
      expect(json.message).toBe(
        `Error attempting to start application: ${startApplicationError.message}`,
      );
    },
  );
});
