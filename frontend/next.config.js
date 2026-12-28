// @ts-check

const withNextIntl = require("next-intl/plugin")();
const nrExternals = require("newrelic/load-externals");

/**
 * Configure the base path for the app. Useful if you're deploying to a subdirectory (like GitHub Pages).
 * If this is defined, you'll need to set the base path anywhere you use relative paths, like in
 * `<a>`, `<img>`, or `<Image>` tags. Next.js handles this for you automatically in `<Link>` tags.
 * @see https://nextjs.org/docs/api-reference/next.config.js/basepath
 * @example "/test" results in "localhost:3000/test" as the index page for the app
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH;

const cspHeader = `
    default-src 'self';
    script-src 'self' 'unsafe-eval' 'unsafe-inline';
    style-src 'self' 'unsafe-inline';
    img-src 'self' blob: data:;
    font-src 'self' https://fonts.gstatic.com;
    object-src 'none';
    connect-src 'self' https://bam.nr-data.net https://www.google-analytics.com;
    base-uri 'self';
    media-src 'self';
    style-src-elem 'self' 'unsafe-inline' https://fonts.googleapis.com/;
    script-src-elem 'self' 'unsafe-inline' https://www.googletagmanager.com/ https://fonts.googleapis.com/ https://js-agent.newrelic.com/ https://dap.digitalgov.gov/;
    form-action 'self';
    frame-ancestors 'none';
    upgrade-insecure-requests;
    `;

const securityHeaders = [
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Content-Security-Policy",
    value: cspHeader.replace(/\n/g, ""),
  },
  {
    key: "X-Frame-Options",
    value: "SAMEORIGIN",
  },
];

// warning about overriding caching for these paths in dev mode, so don't
const nextStaticBase =
  process.env.NODE_ENV === "production"
    ? "/_next/static"
    : "/_next_fake_path_for_localhost/static";

// only work on these rules running npm run build && npm run start or you'll get the dev/hotreload file names and stuff and confuse things
const headers = [
  // cache as default, proxy will make sure page responses aren't cached
  {
    source: "/:path*",
    headers: [
      {
        key: "Cache-Control",
        value: "no-store, must-revalidate, max-age=0",
      },
      {
        key: "X-Cache-Rule",
        value: "default",
      },
      {
        key: "X-Cache-Default",
        value: "first",
      },
      {
        key: "Vary",
        value: "Accept-Language",
      },
    ],
  },
  // in "production" these are cacheable, in "development" the path cheat above will ensure we don't cache
  {
    source: `${nextStaticBase}/:asset*`,
    headers: [
      {
        key: "Cache-Control",
        value:
          "s-maxage=216001, stale-while-revalidate=600, stale-if-error=43200",
      },
      {
        key: "X-Cache-Rule",
        value: "static",
      },
      {
        key: "X-Cache-Static",
        value: ":asset*",
      },
    ],
  },
  {
    source: `${nextStaticBase}/media/:asset*`,
    headers: [
      {
        key: "Cache-Control",
        value:
          "s-maxage=216001, stale-while-revalidate=600, stale-if-error=43200",
      },
      {
        key: "X-Cache-Rule",
        value: "media",
      },
      {
        key: "X-Cache-Static",
        value: ":asset*",
      },
    ],
  },
  // search page is stored 1 hour, stale 1 min, stale if error 5 mins
  {
    source: "/search",
    headers: [
      {
        key: "Cache-Control",
        //value: "s-maxage=3600, stale-while-revalidate=60, stale-if-error=300",
        value: "no-store, must-revalidate, max-age=0",
      },
      {
        key: "X-Cache-Rule",
        value: "search",
      },
      {
        key: "X-Cache-Search",
        value: "hit",
      },
    ],
  },
  // opportunity pages are stored 10 mins, stale 1 min, stale if error 5 mins
  {
    source: "/opportunity/:id(\\d{1,})",
    headers: [
      {
        key: "Cache-Control",
        //value: "s-maxage=600, stale-while-revalidate=60, stale-if-error=300",
        value: "no-store, must-revalidate, max-age=0",
      },
    ],
  },
  // don't cache the form
  {
    source: "/subscribe/:path*",
    headers: [
      {
        key: "Cache-Control",
        value: "no-store, must-revalidate, max-age=0",
      },
    ],
  },
  // don't cache the api
  {
    source: "/api/:path*",
    headers: [
      {
        key: "Cache-Control",
        value: "no-store, must-revalidate, max-age=0",
      },
      {
        key: "X-Cache-Rule",
        value: "api",
      },
    ],
  },
  {
    source: "/print/:path*",
    headers: [
      {
        key: "Cache-Control",
        value: "no-store, must-revalidate, max-age=0",
      },
    ],
  },
  // don't cache the post-sign-in redirect page, which can carry a signed-out
  // user's saved destination (locales from src/i18n/config.ts)
  {
    source: "/:locale(en|es)?/login",
    headers: [
      {
        key: "Cache-Control",
        value: "no-store, must-revalidate, max-age=0",
      },
    ],
  },
];

const isCi = Boolean(process.env.CI);

if (!isCi)
  headers.push({
    source: "/(.*)",
    headers: securityHeaders,
  });

const nextConfig = {
  async headers() {
    return headers;
  },
  // see https://nextjs.org/docs/messages/api-routes-response-size-limit
  // warning about unrecognized key can be ignored
  api: {
    bodyParser: {
      sizeLimit: "2000mb",
    },
  },
  basePath,
  reactStrictMode: true,
  // Output only the necessary files for a deployment, excluding irrelevant node_modules
  // https://nextjs.org/docs/app/api-reference/next-config-js/output
  output: "standalone",
  sassOptions: {
    silenceDeprecations: ["if-function", "import", "global-builtin"],
    loadPaths: [
      "./node_modules/@uswds",
      "./node_modules/@uswds/uswds/packages",
    ],
  },
  serverExternalPackages: ["newrelic"],
  webpack: (config) => {
    nrExternals(config);
    return config;
  },
  // The Docker builder stage copies only `src`, so type-check the app without
  // test files that import fixtures from `stories/` and `tests/`
  typescript: {
    tsconfigPath: "tsconfig.build.json",
  },
  eslint: {
    dirs: [
      "src",
      "stories",
      ".storybook",
      "tests",
      "scripts",
      "frontend",
      "lib",
      "types",
    ],
  },
  experimental: {
    // Do not enable `experimental.testProxy` here. It makes Next install the
    // @mswjs/interceptors ClientRequest interceptor, which wraps the socket for
    // every outbound request. Because `output: "standalone"` bakes this config
    // into `server.js` at build time, that wrapper ships to deployed
    // environments, where on Next >=16.3.3 it can begin a second write on an
    // in-flight TLS socket and trip the uncatchable Node assertion
    // `!current_write_` in TLSWrap::DoWrite, aborting the server process.
    // Nothing here uses `next/experimental/testmode` — Playwright drives a real
    // server via `baseUrl` (see tests/playwright.config.ts).
    proxyClientMaxBodySize: "2000mb",
    serverActions: {
      bodySizeLimit: "2000mb",
    },
  },
  async redirects() {
    return [
      {
        source: "/process",
        destination: "/roadmap",
        permanent: false,
      },
      {
        source: "/subscribe",
        destination: "/newsletter",
        permanent: false,
      },
      {
        source: "/subscribe/confirmation",
        destination: "/newsletter/confirmation",
        permanent: false,
      },
      {
        source: "/subscribe/unsubscribe",
        destination: "/newsletter/unsubscribe",
        permanent: false,
      },
      {
        source: "/organization/:segments*",
        destination: "/workspace/organizations/:segments*",
        permanent: false,
      },
      {
        source: "/organizations/:segments*",
        destination: "/workspace/organizations/:segments*",
        permanent: false,
      },
      {
        source: "/workspace/applications/application/:segments*",
        destination: "/workspace/applications/:segments*",
        permanent: false,
      },
      {
        source: "/applications/application/:segments*",
        destination: "/workspace/applications/:segments*",
        permanent: false,
      },
      {
        source: "/applications/:segments*",
        destination: "/workspace/applications/:segments*",
        permanent: false,
      },
      {
        source: "/developer",
        destination: "/developers",
        permanent: false,
      },
      {
        source: "/api-dashboard",
        destination: "/developers/api-dashboard",
        permanent: false,
      },
      {
        source: "/dashboard",
        destination: "/workspace",
        permanent: false,
      },
      {
        source: "/saved-opportunities",
        destination: "/workspace/saved-opportunities",
        permanent: false,
      },
      {
        source: "/saved-search-queries",
        destination: "/workspace/saved-search-queries",
        permanent: false,
      },
    ];
  },
};

module.exports = withNextIntl(nextConfig);
