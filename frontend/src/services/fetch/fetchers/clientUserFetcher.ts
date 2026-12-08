"use client";

import { debounce } from "lodash";
import { UserProfile } from "src/types/authTypes";

// asks the server for the current session state on every call
// not using clientFetch since we don't need to check the expiration here
// and also that'd create a circular dependency chain in the cilentFetch hook
export const userFetcher = async (): Promise<UserProfile> => {
  const response = await fetch("/api/auth/session", { cache: "no-store" });
  if (response.ok && response.status === 200) {
    const data = (await response.json()) as UserProfile;
    return data;
  }
  throw new Error(`Unable to fetch user: ${response.status}`);
};

// if we don't debounce this call we get multiple requests going out on page load.
// Callers within 500ms of the last call get its result instead of a new request.
export const debouncedUserFetcher = debounce(userFetcher, 500, {
  leading: true,
  trailing: false,
});
