import { render, screen, waitFor } from "@testing-library/react";
import UserProvider from "src/services/auth/UserProvider";
import { useUser } from "src/services/auth/useUser";
import { debouncedUserFetcher } from "src/services/fetch/fetchers/clientUserFetcher";
import { UserProfile } from "src/types/authTypes";

import { RouteChangeWatcher } from "src/components/core/header/RouteChangeWatcher";

const routerRefreshMock = jest.fn();
const mockRouter = { refresh: () => routerRefreshMock() as unknown };
let mockPathname = "/";
// Next returns the same search params object until the query changes
const mockSearchParams = new URLSearchParams();

jest.mock("src/services/event/postUserEvent", () => ({
  postUserEvent: jest.fn(),
}));

jest.mock("next/navigation", () => ({
  useRouter: () => mockRouter,
  usePathname: () => mockPathname,
  useSearchParams: () => mockSearchParams,
}));

// the real session fetchers (including the 500ms debounce) run against this
// server state; only the network call is replaced
let serverSession: UserProfile;
const sessionRequestMock = jest.fn((_url: string) =>
  Promise.resolve({
    ok: true,
    status: 200,
    json: () => Promise.resolve(serverSession),
  } as Response),
);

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
  const originalFetch = global.fetch;
  beforeEach(() => {
    mockPathname = "/";
    global.fetch = sessionRequestMock as unknown as typeof global.fetch;
  });
  afterEach(() => {
    global.fetch = originalFetch;
    // each test starts outside the debounce window of the previous test's requests
    debouncedUserFetcher.cancel();
    jest.clearAllMocks();
  });

  it("signs the user out on a route change right after a session check, when another tab has signed out", async () => {
    serverSession = UNEXPIRED_SIGNED_IN_USER;
    const { isLoggedIn, hasBeenLoggedOut, navigateTo } = renderWatcher();
    await waitFor(() => expect(isLoggedIn()).toHaveTextContent("true"));

    // another tab signs out, then this tab navigates at once, well inside the
    // 500ms window in which the debounced fetcher would reuse "signed in"
    serverSession = { isLoggedIn: false };
    navigateTo("/workspace");

    await waitFor(() => expect(isLoggedIn()).toHaveTextContent("false"));
    expect(hasBeenLoggedOut()).toHaveTextContent("true");
    expect(routerRefreshMock).toHaveBeenCalledTimes(1);
    expect(sessionRequestMock).toHaveBeenCalledTimes(2);
  });

  it("keeps a signed-in user signed in on a route change while the server session is valid", async () => {
    serverSession = UNEXPIRED_SIGNED_IN_USER;
    const { isLoggedIn, hasBeenLoggedOut, navigateTo } = renderWatcher();
    await waitFor(() => expect(isLoggedIn()).toHaveTextContent("true"));

    navigateTo("/workspace");

    await waitFor(() => expect(sessionRequestMock).toHaveBeenCalledTimes(2));
    expect(isLoggedIn()).toHaveTextContent("true");
    expect(hasBeenLoggedOut()).toHaveTextContent("false");
    expect(routerRefreshMock).not.toHaveBeenCalled();
  });

  it("does not check the session again when re-rendered without a route change", async () => {
    serverSession = UNEXPIRED_SIGNED_IN_USER;
    const { isLoggedIn, rerenderSameRoute } = renderWatcher();
    await waitFor(() => expect(isLoggedIn()).toHaveTextContent("true"));

    rerenderSameRoute();

    expect(sessionRequestMock).toHaveBeenCalledTimes(1);
  });

  it("does not check the session on a route change for a signed-out user", async () => {
    serverSession = { isLoggedIn: false };
    const { isLoggedIn, navigateTo } = renderWatcher();
    await waitFor(() => expect(isLoggedIn()).toHaveTextContent("false"));

    navigateTo("/search");

    expect(sessionRequestMock).toHaveBeenCalledTimes(1);
  });
});
