/**
 * authenticateE2eUser is a high-level helper for E2E test authentication.
 *
 * Both local and staging use the same mechanism: fetch a session token for a
 * seeded test user from the staging-only internal endpoint
 * POST /v1/internal/e2e-token (authorized by the test-user-manager API key),
 * then encode it into a spoofed client session cookie. This means tests can be
 * run individually or as part of the full suite without any changes.
 *
 * Test users are chosen via a TestUserKey (see test-users.ts). Spoofing is the
 * only supported path - seeded test users have no login credentials or MFA - so
 * any failure throws and fails the test rather than falling back to a real login.
 */

import { type BrowserContext, type Page } from "@playwright/test";
import playwrightEnv from "tests/e2e/playwright-env";
import { createSpoofedSessionCookie } from "tests/e2e/utils/auth/login-utils";
import {
  getShardedOrgCollaboratorId,
  getShardedPrimaryOrgAdminId,
} from "tests/e2e/utils/auth/sharded-test-user-utils";
import {
  getTestUserId,
  type TestUserKey,
} from "tests/e2e/utils/auth/test-users";

const { baseUrl, apiUrl, testUserManagerApiKey } = playwrightEnv;

// Fetches a server-side session token for a test user by calling the internal
// e2e-token endpoint with the manager API key and the target user id.
const fetchE2eSessionToken = async (
  userId: string,
  sessionDurationSeconds?: number,
): Promise<string> => {
  if (!testUserManagerApiKey) {
    throw new Error(
      "Unable to spoof login: test user manager API key is not set",
    );
  }
  const response = await fetch(`${apiUrl}/v1/internal/e2e-token`, {
    headers: {
      "X-API-Key": testUserManagerApiKey,
      "Content-Type": "application/json",
    },
    method: "POST",
    body: JSON.stringify({
      user_id: userId,
      session_duration_seconds: sessionDurationSeconds,
    }),
  });
  if (!response.ok) {
    throw new Error(`unable to fetch e2e user token: ${response.status}`);
  }
  const json = (await response.json()) as { data: { token: string } };
  return json.data.token;
};

// The user the browser session was created for and its API session token
export type E2eUserSession = { userId: string; token: string };

// Users that are spread across a seeded pool, one per worker/shard, because tests
// change their data. Every other key maps to one user.
const getUserId = (testUserKey: TestUserKey | "pooledOrgCollaborator") => {
  switch (testUserKey) {
    case "primaryOrgAdmin":
      return getShardedPrimaryOrgAdminId();
    case "pooledOrgCollaborator":
      return getShardedOrgCollaboratorId();
    default:
      return getTestUserId(testUserKey);
  }
};

export async function authenticateE2eUser(
  page: Page,
  context: BrowserContext,
  isMobile: boolean,
  testUserKey: TestUserKey | "pooledOrgCollaborator" = "primaryOrgAdmin",
  { sessionDurationSeconds }: { sessionDurationSeconds?: number } = {},
): Promise<E2eUserSession> {
  const userId = getUserId(testUserKey);
  const token = await fetchE2eSessionToken(userId, sessionDurationSeconds);
  await createSpoofedSessionCookie(context, token, sessionDurationSeconds);

  // Give the spoofed session cookie a moment to settle before navigating, then
  // let the page hydrate the authenticated state after load. Mobile needs longer
  // waits due to slower rendering and session establishment on smaller viewports.
  const preNavWait = isMobile ? 2000 : 1000;
  const postNavWait = isMobile ? 4000 : 2000;
  await page.waitForTimeout(preNavWait);
  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(postNavWait);

  // Lets a test make API calls as the same user the browser is logged in as
  return { userId, token };
}
