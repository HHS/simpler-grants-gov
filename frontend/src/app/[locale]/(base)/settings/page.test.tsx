import { render, screen } from "@testing-library/react";
import Settings from "src/app/[locale]/(base)/settings/page";
import {
  InternalServerError,
  MissingAuthError,
  UnauthorizedError,
} from "src/errors";

import { JSX } from "react";

const mockGetUserDetails = jest.fn();

jest.mock("next-intl/server", () => ({
  getTranslations: () => (key: string) => key,
}));

jest.mock("src/services/auth/session", () => ({
  getSession: () =>
    Promise.resolve({
      token: "session-token",
      user_id: "1",
      email: "user@example.com",
    }),
}));

jest.mock("src/services/fetch/fetchers/userFetcher", () => ({
  getUserDetails: (...args: unknown[]): unknown => mockGetUserDetails(...args),
}));

jest.mock("src/services/logger/simplerLogger", () => ({
  logger: { error: jest.fn(), warn: jest.fn() },
}));

jest.mock(
  "src/app/[locale]/(base)/settings/_components/UserProfileForm",
  () => ({
    UserProfileForm: () => <div>USER PROFILE FORM</div>,
  }),
);

jest.mock("src/components/core/UnauthenticatedMessage", () => ({
  UnauthenticatedMessage: () => <div>SHARED SIGNED OUT MESSAGE</div>,
}));

const renderSettings = async () => {
  render((await Settings()) as JSX.Element);
};

describe("Settings page", () => {
  afterEach(() => jest.clearAllMocks());

  it("renders the user profile form", async () => {
    mockGetUserDetails.mockResolvedValue({ user_id: "1" });

    await renderSettings();

    expect(screen.getByText("USER PROFILE FORM")).toBeInTheDocument();
  });

  it.each([
    ["missing", new MissingAuthError()],
    ["rejected", new UnauthorizedError("unauthorized")],
  ])(
    "renders the shared signed-out message when authentication is %s",
    async (_label, authenticationError) => {
      mockGetUserDetails.mockRejectedValue(authenticationError);

      await renderSettings();

      expect(screen.getByText("SHARED SIGNED OUT MESSAGE")).toBeInTheDocument();
      expect(screen.queryByText("fetchError")).not.toBeInTheDocument();
    },
  );

  it("still renders the fetch error for other failures", async () => {
    mockGetUserDetails.mockRejectedValue(
      new InternalServerError("server error"),
    );

    await renderSettings();

    expect(screen.getByText("fetchError")).toBeInTheDocument();
    expect(
      screen.queryByText("SHARED SIGNED OUT MESSAGE"),
    ).not.toBeInTheDocument();
  });
});
