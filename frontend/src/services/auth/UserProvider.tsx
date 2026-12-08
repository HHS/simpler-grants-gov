"use client";

// note that importing these individually allows us to mock them, otherwise mocks don't work :shrug:
import { useGetCookie } from "cookies-next";
import noop from "lodash/noop";
import { FeatureFlags } from "src/constants/defaultFeatureFlags";
import { UserContext } from "src/services/auth/useUser";
import { postUserEvent } from "src/services/event/postUserEvent";
import { FEATURE_FLAGS_KEY } from "src/services/featureFlags/featureFlagHelpers";
import {
  debouncedUserFetcher,
  userFetcher,
} from "src/services/fetch/fetchers/clientUserFetcher";
import { UserProfile } from "src/types/authTypes";
import { isExpired, isExpiring } from "src/utils/dateUtil";

import { useRouter } from "next/navigation";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

// lodash types a debounced call as possibly returning undefined
type SessionFetch = () => Promise<UserProfile> | undefined;

// setTimeout overflows past this delay
const MAX_TIMEOUT_DELAY_MS = 2 ** 31 - 1;
const EXPIRATION_CHECK_BUFFER_MS = 1000;

export default function UserProvider({
  featureFlagDefaults,
  children,
}: {
  featureFlagDefaults: FeatureFlags;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const getCookie = useGetCookie();
  const cookie = decodeURIComponent(getCookie(FEATURE_FLAGS_KEY) || "{}");
  const [localUser, setLocalUser] = useState<UserProfile>();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [userFetchError, setUserFetchError] = useState<Error | undefined>();
  const [hasBeenLoggedOut, setHasBeenLoggedOut] = useState<boolean>(false);
  const [defaultFeatureFlags] = useState<FeatureFlags>(featureFlagDefaults);
  const [userFeatureFlags, setUserFeatureFlags] = useState<FeatureFlags>({});
  const reportedExpiration = useRef<number>(undefined);

  // a workaround, as setting this in default state value results in hydration error
  useEffect(() => {
    const flagsFromCookie = JSON.parse(cookie) as FeatureFlags;
    // TODO #9633
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUserFeatureFlags(flagsFromCookie);
  }, [cookie]);

  const featureFlags = useMemo(() => {
    return {
      ...defaultFeatureFlags,
      ...userFeatureFlags,
    };
  }, [defaultFeatureFlags, userFeatureFlags]);

  const loadUserSession = useCallback(
    async (fetchUser: SessionFetch) => {
      setHasBeenLoggedOut(false);
      setIsLoading(true);
      try {
        // there was custom logic around 204 responses in the original function
        // TBD if removing that will cause any problems
        const fetchedUser = await fetchUser();
        if (fetchedUser) {
          setLocalUser(fetchedUser);
          setUserFetchError(undefined);
          setIsLoading(false);
          if (localUser?.isLoggedIn && !fetchedUser.isLoggedIn) {
            // Report each expired session once; an earlier signed-out response is not an expiry.
            if (
              isExpired(localUser.expiresAt) &&
              reportedExpiration.current !== localUser.expiresAt
            ) {
              reportedExpiration.current = localUser.expiresAt;
              postUserEvent({ name: "session_expired" });
            }
            setHasBeenLoggedOut(true);
            router.refresh();
          }
          return;
        }
        throw new Error("received empty user session");
      } catch (e) {
        setIsLoading(false);
        setUserFetchError(e as Error);
      }
    },
    [localUser, router],
  );

  // automatic checks (startup, expiration timer, activity) can share a result from
  // the last 500ms, so simultaneous callers make a single request
  const getUserSession = useCallback(
    () => loadUserSession(debouncedUserFetcher),
    [loadUserSession],
  );

  // explicit refreshes always ask the server, so a recent result can't hide a
  // session that ended since (for example, a sign out in another tab)
  const refreshUser = useCallback(
    () => loadUserSession(userFetcher),
    [loadUserSession],
  );

  const logoutLocalUser = useCallback(() => {
    setLocalUser({ ...(localUser as UserProfile), isLoggedIn: false });
  }, [localUser]);

  // fetch user on hook startup
  useEffect(() => {
    if (localUser) return;
    // TODO #9633
    // eslint-disable-next-line react-hooks/set-state-in-effect
    getUserSession().then(noop).catch(noop);
  }, [localUser, getUserSession]);

  const resetHasBeenLoggedOut = useCallback(
    () => setHasBeenLoggedOut(false),
    [],
  );

  // checks user token expiration time and refreshes the local user if it has expired
  // in order to perform a logout
  const refreshIfExpired = useCallback(async (): Promise<
    boolean | undefined
  > => {
    if (!localUser?.isLoggedIn) {
      return;
    }
    if (isExpired(localUser?.expiresAt)) {
      await getUserSession().then(noop).catch(noop);
      return true;
    }
  }, [localUser?.expiresAt, localUser?.isLoggedIn, getUserSession]);

  // if token is less than 10 mins from its expiration, refresh the user to get a token refresh
  const refreshIfExpiring = useCallback(async () => {
    if (isExpiring(localUser?.expiresAt)) {
      await getUserSession().then(noop).catch(noop);
      return true;
    }
  }, [localUser?.expiresAt, getUserSession]);

  useEffect(() => {
    if (
      !featureFlags.enableSessionExpirationAlerts ||
      !localUser?.isLoggedIn ||
      !localUser.expiresAt
    ) {
      return;
    }
    const delay = localUser.expiresAt - Date.now() + EXPIRATION_CHECK_BUFFER_MS;
    if (delay > MAX_TIMEOUT_DELAY_MS) return;
    const timeout = setTimeout(
      () => {
        getUserSession().then(noop).catch(noop);
      },
      Math.max(delay, 0),
    );
    return () => clearTimeout(timeout);
  }, [
    featureFlags.enableSessionExpirationAlerts,
    localUser?.isLoggedIn,
    localUser?.expiresAt,
    getUserSession,
  ]);

  const value = useMemo(
    () => ({
      user: localUser,
      error: userFetchError,
      isLoading,
      refreshUser,
      hasBeenLoggedOut,
      logoutLocalUser,
      refreshIfExpired,
      refreshIfExpiring,
      resetHasBeenLoggedOut,
      featureFlags,
      userFeatureFlags,
      defaultFeatureFlags,
    }),
    [
      localUser,
      userFetchError,
      isLoading,
      refreshUser,
      hasBeenLoggedOut,
      logoutLocalUser,
      refreshIfExpired,
      refreshIfExpiring,
      resetHasBeenLoggedOut,
      featureFlags,
      userFeatureFlags,
      defaultFeatureFlags,
    ],
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}
