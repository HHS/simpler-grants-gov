/**
 * @file Middleware allows you to run code before a request is completed. Then, based on
 * the incoming request, you can modify the response by rewriting, redirecting,
 * modifying the request or response headers, or responding directly.
 * @see https://nextjs.org/docs/app/building-your-application/routing/middleware
 */
import { AUTH_GATED_PATH_PREFIXES } from "src/constants/auth";
import { defaultLocale, locales } from "src/i18n/config";
import {
  applyCorrelationId,
  getRequestCorrelationId,
} from "src/services/correlationId/correlationIdMiddleware";
import { featureFlagsManager } from "src/services/featureFlags/FeatureFlagManager";

import createIntlMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";

import { environment } from "./constants/environments";
import { logRequest } from "./services/logger/simplerLogger";

export const config = {
  matcher: [
    /*
     * Run Middleware on all request paths except these:
     * - Api routes
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - images (static files in public/images/ directory)
     */
    "/((?!_next/static|_next/image|sitemap|public|img|uswds|images|robots.txt|site.webmanifest|favicon.ico).*)",
    /**
     * Fix issue where the pattern above was causing middleware
     * to not run on the homepage:
     */
    "/",
  ],
};

/**
 * Detect the user's preferred language and redirect to a localized route
 * if the preferred language isn't the current locale.
 */
const i18nMiddleware = createIntlMiddleware({
  locales,
  defaultLocale,
  // Don't prefix the URL with the locale when the locale is the default locale (i.e. "en-US")
  localePrefix: "as-needed",
});

const handleCdnTest = (request: NextRequest) => {
  const url = new URL(request.url);
  const params = new URLSearchParams(url.search);

  const cacheControl: string[] = [];
  cacheControl.push(`max-age=${params.get("max-age") || "10"}`);
  cacheControl.push(
    params.get("cache") ||
      (request.cookies.has("session") &&
      request.cookies.get("session")?.value !== ""
        ? "no-store"
        : "public"),
  );

  const response = new NextResponse(
    JSON.stringify({ params: params.entries(), cacheControl }),
    {
      status: 200,
      headers: {
        "Cache-Control": cacheControl.join(", "),
        "Content-Type": "application/json",
      },
    },
  );

  return response;
};

// cache/index policy only, not authorization
const isAuthGatedPath = (pathname: string): boolean => {
  const lowerCasePathname = pathname.toLowerCase();
  const localePrefix = locales
    .map((locale) => `/${locale}`)
    .find(
      (prefix) =>
        lowerCasePathname === prefix ||
        lowerCasePathname.startsWith(`${prefix}/`),
    );
  const unlocalizedPathname = localePrefix
    ? lowerCasePathname.slice(localePrefix.length) || "/"
    : lowerCasePathname;
  return AUTH_GATED_PATH_PREFIXES.some(
    (prefix) =>
      unlocalizedPathname === prefix ||
      unlocalizedPathname.startsWith(`${prefix}/`),
  );
};

const isACdnTestRequest = (request: NextRequest): boolean => {
  return (
    request.url.includes("/cdn") &&
    ["dev", "local"].indexOf(environment.ENVIRONMENT) > -1
  );
};

export default function proxy(request: NextRequest): NextResponse {
  // only allow for cdn testing/troubleshooting in lower envs

  if (isACdnTestRequest(request)) {
    const testResponse = applyCorrelationId(request, handleCdnTest(request));
    logRequest(
      request,
      testResponse,
      getRequestCorrelationId(request, testResponse),
    );
    return testResponse;
  }

  const isApiRoute = !!request.url.match(/api\//);
  const response = applyCorrelationId(
    request,
    isApiRoute
      ? featureFlagsManager.middleware(request, NextResponse.next())
      : featureFlagsManager.middleware(request, i18nMiddleware(request)),
  );
  // read once from the response, which carries a newly generated id on a
  // visitor's first request, before it is copied onto any derived response
  const correlationId = getRequestCorrelationId(request, response);

  // Check for site-wide maintenance mode.
  // Pass searchParams so query param overrides (e.g. ?_ff=maintenanceMode:false)
  // take effect immediately instead of reading stale request cookies.
  const searchParamsDict: Record<string, string> = {};
  request.nextUrl.searchParams.forEach((value, key) => {
    searchParamsDict[key] = value;
  });
  const isMaintenanceMode = featureFlagsManager.isFeatureEnabled(
    "maintenanceMode",
    request.cookies,
    searchParamsDict,
  );
  const isMaintenancePage = request.nextUrl.pathname.includes("/maintenance");

  if (isMaintenanceMode && !isMaintenancePage && !isApiRoute) {
    const maintenanceUrl = new URL("/maintenance", request.url);
    const maintenanceResponse = NextResponse.redirect(maintenanceUrl);
    // Copy cookies from the middleware response so flag changes persist in the browser
    response.headers.getSetCookie().forEach((cookie) => {
      maintenanceResponse.headers.append("Set-Cookie", cookie);
    });
    logRequest(request, maintenanceResponse, correlationId);
    return maintenanceResponse;
  }

  // in Next 15 there is an experimental `unauthorized` function that will send a 401
  // code to the client and display an unauthorized page
  // see https://nextjs.org/docs/app/api-reference/functions/unauthorized
  // For now we can set status codes on auth redirect errors here
  if (request.url.includes("/error")) {
    return new NextResponse(response.body, {
      status: 500,
      headers: response.headers,
    });
  }
  if (request.url.includes("/unauthorized")) {
    return new NextResponse(response.body, {
      status: 401,
      headers: response.headers,
    });
  }
  if (isAuthGatedPath(request.nextUrl.pathname)) {
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  } else if (
    request.cookies.has("session") &&
    request.cookies.get("session")?.value !== ""
  ) {
    response.headers.set(
      "Cache-Control",
      "no-store, must-revalidate, max-age=0",
    );
    response.headers.set("X-Cache-Session-Proxy", "hit");
  }

  // Don't cache any pages, doing this here simplifies the headers in next.config where we can then cache things by default and it'll only apply to static resources for now
  // auth gated pages have this enforced above, want to keep that even when we start caching pages down here, so leave that separate for now and skip down here
  if (!isAuthGatedPath(request.nextUrl.pathname)) {
    response.headers.set(
      "Cache-Control",
      "no-store, must-revalidate, max-age=0",
    );
    response.headers.set("X-Cache-Override", "proxy");
  }

  logRequest(request, response, correlationId);

  return response;
}
