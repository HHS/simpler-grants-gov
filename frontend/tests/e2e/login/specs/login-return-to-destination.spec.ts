/**
 * @feature Sign in returns to the original page
 * @featureFile e2e/login/features/login-return-to-destination.feature
 * @scenario Local mock Login.gov round trip from an auth-gated page, a "Sign in" click before the page's scripts load (server-side Referer fallback), and browser Back from the IdP
 */

import {
  expect,
  test,
  type Page,
  type Route,
  type TestInfo,
} from "@playwright/test";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";

const { SMOKE, FULL_REGRESSION } = VALID_TAGS;
const { baseUrl, targetEnv } = playwrightEnv;

const TIMEOUT = 30000;

// The local API returns to http://localhost:3000/api/auth/callback
// (LOGIN_FINAL_DESTINATION in api/local.env and ci-frontend-e2e.yml). sessionStorage
// and cookies do not carry over between 127.0.0.1 and localhost, so the flow has to
// start on localhost.
const appOrigin = (() => {
  const url = new URL(baseUrl);
  if (url.hostname === "127.0.0.1") url.hostname = "localhost";
  return url.origin;
})();

const ORIGINAL_PATH = "/workspace?utm_source=e2e&example=value";
const ORIGINAL_URL = `${appOrigin}${ORIGINAL_PATH}`;

// The API creates the user on first login. Its lookup-then-insert is not atomic,
// so each test execution (test and project, repeat, retry) signs in as its own
// subject and concurrent first logins never race to create the same user.
const mockIdpSubject = (testInfo: TestInfo): string =>
  `e2e-login-return-to-destination-${testInfo.testId}-${testInfo.repeatEachIndex}-${testInfo.retry}`;

const ACCOUNT_MENU = 'button[aria-controls="Account"]';

// Set by /api/auth/login from the Referer (src/services/auth/loginRedirectFallback.ts)
const LOGIN_REDIRECT_FALLBACK_COOKIE = "login-redirect-fallback";

// All of the app's client JavaScript, including React and the LoginLink click
// handler that saves the destination to sessionStorage. Scoped to the app origin
// so the mock Login.gov page is unaffected.
const APP_CLIENT_SCRIPTS = `${appOrigin}/_next/static/**/*.js`;

const mockIdpUsernameInput = (page: Page) =>
  page.locator('input[name="username"]');

const signedOutAlert = (page: Page) =>
  page.locator(".usa-alert--error").filter({ hasText: "Not signed in" });

// The page's own "Sign in" button, not the header's "Sign In" link.
const pageSignInLink = (page: Page) =>
  page.getByRole("main").getByRole("link", { name: "Sign in", exact: true });

// Rendered only inside the Workspace AuthenticationGate, for a signed-in user.
const workspaceDashboardHeading = (page: Page) =>
  page.getByRole("heading", {
    level: 1,
    name: "Welcome to your workspace dashboard.",
  });

const loginRedirectFallbackCookieValue = async (
  page: Page,
): Promise<string | undefined> => {
  const cookies = await page.context().cookies(appOrigin);
  const fallbackCookie = cookies.find(
    (cookie) => cookie.name === LOGIN_REDIRECT_FALLBACK_COOKIE,
  );
  return fallbackCookie ? decodeURIComponent(fallbackCookie.value) : undefined;
};

const expectSignedOutGatedPage = async (page: Page) => {
  await expect(page).toHaveURL(ORIGINAL_URL);
  await expect(signedOutAlert(page)).toBeVisible({ timeout: TIMEOUT });
  await expect(pageSignInLink(page)).toBeVisible();
  await expect(page.locator(ACCOUNT_MENU)).toHaveCount(0);
};

const startSignInFromGatedPage = async (page: Page) => {
  await page.goto(ORIGINAL_URL, { waitUntil: "load" });
  await expectSignedOutGatedPage(page);

  await pageSignInLink(page).click();

  await expect(mockIdpUsernameInput(page)).toBeVisible({ timeout: TIMEOUT });
};

const completeMockIdpSignIn = async (page: Page, testInfo: TestInfo) => {
  await mockIdpUsernameInput(page).fill(mockIdpSubject(testInfo));
  await page.getByRole("button", { name: "Sign-in" }).click();
};

const expectSignedInOriginalPage = async (page: Page) => {
  await expect(page).toHaveURL(ORIGINAL_URL, { timeout: TIMEOUT });
  expect(new URL(page.url()).searchParams.get("utm_source")).toBe("e2e");

  await expect(page.locator(ACCOUNT_MENU)).toHaveCount(1, {
    timeout: TIMEOUT,
  });
  await expect(workspaceDashboardHeading(page)).toBeVisible();
  await expect(signedOutAlert(page)).toHaveCount(0);
};

test.describe("Sign in returns to the original page", () => {
  test.skip(
    targetEnv !== "local",
    "Uses the local mock Login.gov server, which only exists in the local stack",
  );
  // WebKit applies the app's CSP upgrade-insecure-requests to http://localhost, so
  // the page's scripts never load and "Sign in" never hydrates. Firefox has not
  // been validated against the local stack.
  test.skip(
    ({ browserName }) => browserName !== "chromium",
    "Local sign-in round trip runs only on Chromium",
  );

  test(
    "signing in returns to the exact original pathname and query",
    { tag: [SMOKE] },
    async ({ page }, testInfo) => {
      await startSignInFromGatedPage(page);

      await completeMockIdpSignIn(page, testInfo);

      await expectSignedInOriginalPage(page);
    },
  );

  test(
    "a sign-in click before the page's scripts load still returns to the original page",
    { tag: [FULL_REGRESSION] },
    async ({ page }, testInfo) => {
      // Abort the app's scripts so the gated page never hydrates: the "Sign in"
      // click is a plain link navigation and nothing is saved to sessionStorage.
      // Only the Referer fallback in /api/auth/login can carry the destination.
      const blockedScriptUrls: string[] = [];
      const blockAppClientScript = async (route: Route) => {
        blockedScriptUrls.push(route.request().url());
        await route.abort();
      };
      await page.route(APP_CLIENT_SCRIPTS, blockAppClientScript);

      await startSignInFromGatedPage(page);

      // guards against the pattern silently matching nothing if the asset path changes
      expect(blockedScriptUrls.length).toBeGreaterThan(0);
      expect(await loginRedirectFallbackCookieValue(page)).toBe(ORIGINAL_PATH);

      // /login needs its scripts to read the fallback and redirect
      await page.unroute(APP_CLIENT_SCRIPTS, blockAppClientScript);
      await completeMockIdpSignIn(page, testInfo);

      await expectSignedInOriginalPage(page);
      // /login clears the fallback once it has used it
      await expect
        .poll(() => loginRedirectFallbackCookieValue(page), {
          timeout: TIMEOUT,
        })
        .toBeUndefined();
    },
  );

  test(
    "browser Back from Login.gov returns to the original page, still signed out",
    { tag: [FULL_REGRESSION] },
    async ({ page }) => {
      await startSignInFromGatedPage(page);

      const mainFrameNavigations: string[] = [];
      page.on("framenavigated", (frame) => {
        if (frame === page.mainFrame()) mainFrameNavigations.push(frame.url());
      });

      await page.goBack({ waitUntil: "domcontentloaded" });

      await expectSignedOutGatedPage(page);

      // let any automatic sign-in restart or redirect loop surface before asserting
      await page.waitForLoadState("networkidle");
      await expect(page).toHaveURL(ORIGINAL_URL);
      expect(
        mainFrameNavigations.filter((url) => url !== ORIGINAL_URL),
      ).toEqual([]);
    },
  );
});
