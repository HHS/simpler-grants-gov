import { render, screen, waitFor } from "@testing-library/react";
import UserProvider from "src/services/auth/UserProvider";
import { useUser } from "src/services/auth/useUser";
import { UserProfile } from "src/types/authTypes";

import { RouteChangeWatcher } from "src/components/core/header/RouteChangeWatcher";

const debouncedUserFetcherMock = jest.fn<Promise<UserProfile>, []>();
const routerRefreshMock = jest.fn();
const mockRouter = { refresh: () => routerRefreshMock() as unknown };
let mockPathname = "/";
// Next returns the same search params object until the query changes
const mockSearchParams = new URLSearchParams();

jest.mock("src/services/fetch/fetchers/clientUserFetcher", () => ({
  debouncedUserFetcher: () => debouncedUserFetcherMock(),
}));

jest.mock("src/services/event/postUserEvent", () => ({
  postUserEvent: jest.fn(),
}));

jest.mock("next/navigation", () => ({
  useRouter: () => mockRouter,
  usePathname: () => mockPathname,
  useSearchParams: () => mockSearchParams,
}));

const UserState = () => {
  const { user, hasBeenLoggedOut } = useUser();
  return (
    <>
      <div data-testid="isLoggedIn">{String(user?.isLoggedIn)}</div>
      <div data-testid="hasBeenLoggedOut">{String(hasBeenLoggedOut)}</div>
    </>
  );
};

const tree = () => (
  <UserProvider featureFlagDefaults={{}}>
    <RouteChangeWatcher />
    <UserState />
  </UserProvider>
);

const renderWatcher = () => {
  const { rerender } = render(tree());
  return {
    isLoggedIn: () => screen.getByTestId("isLoggedIn"),
    hasBeenLoggedOut: () => screen.getByTestId("hasBeenLoggedOut"),
    navigateTo: (pathname: string) => {
      mockPathname = pathname;
      rerender(tree());
    },
    rerenderSameRoute: () => rerender(tree()),
  };
};

const UNEXPIRED_SIGNED_IN_USER: UserProfile = {
  isLoggedIn: true,
  expiresAt: Date.now() + 60 * 60 * 1000,
};

describe("RouteChangeWatcher", () => {
  beforeEach(() => {
    mockPathname = "/";
  });
  afterEach(() => jest.clearAllMocks());

  it("signs the user out on a route change when the server session has ended, even though the cached user has not expired", async () => {
    debouncedUserFetcherMock.mockResolvedValue(UNEXPIRED_SIGNED_IN_USER);
    const { isLoggedIn, hasBeenLoggedOut, navigateTo } = renderWatcher();
    await waitFor(() => expect(isLoggedIn()).toHaveTextContent("true"));

    // another tab signs out, ending the shared server session
    debouncedUserFetcherMock.mockResolvedValue({ isLoggedIn: false });
    navigateTo("/workspace");

    await waitFor(() => expect(isLoggedIn()).toHaveTextContent("false"));
    expect(hasBeenLoggedOut()).toHaveTextContent("true");
    expect(routerRefreshMock).toHaveBeenCalledTimes(1);
    expect(debouncedUserFetcherMock).toHaveBeenCalledTimes(2);
  });

  it("keeps a signed-in user signed in on a route change while the server session is valid", async () => {
    debouncedUserFetcherMock.mockResolvedValue(UNEXPIRED_SIGNED_IN_USER);
    const { isLoggedIn, hasBeenLoggedOut, navigateTo } = renderWatcher();
    await waitFor(() => expect(isLoggedIn()).toHaveTextContent("true"));

    navigateTo("/workspace");

    await waitFor(() =>
      expect(debouncedUserFetcherMock).toHaveBeenCalledTimes(2),
    );
    expect(isLoggedIn()).toHaveTextContent("true");
    expect(hasBeenLoggedOut()).toHaveTextContent("false");
    expect(routerRefreshMock).not.toHaveBeenCalled();
  });

  it("does not check the session again when re-rendered without a route change", async () => {
    debouncedUserFetcherMock.mockResolvedValue(UNEXPIRED_SIGNED_IN_USER);
    const { isLoggedIn, rerenderSameRoute } = renderWatcher();
    await waitFor(() => expect(isLoggedIn()).toHaveTextContent("true"));

    rerenderSameRoute();

    expect(debouncedUserFetcherMock).toHaveBeenCalledTimes(1);
  });

  it("does not check the session on a route change for a signed-out user", async () => {
    debouncedUserFetcherMock.mockResolvedValue({ isLoggedIn: false });
    const { isLoggedIn, navigateTo } = renderWatcher();
    await waitFor(() => expect(isLoggedIn()).toHaveTextContent("false"));

    navigateTo("/search");

    expect(debouncedUserFetcherMock).toHaveBeenCalledTimes(1);
  });
});
