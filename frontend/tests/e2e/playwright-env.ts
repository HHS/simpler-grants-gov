import fs from "fs";
import path from "path";
import dotenv from "dotenv";

// Load environment variables from .env.local if it exists
const envPath = path.resolve(__dirname, "..", "..", ".env.local");
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath, quiet: true });
}

// Organization label shown in the "Start new application" modal dropdown: the
// organization every primaryOrgAdmin in the target's user pool administers.
// local: legal_business_name in api/tests/lib/seed_orgs_and_users.py.
// staging: E2E_POOL_ORGANIZATION_NAME in
//   api/src/task/e2e/setup_e2e_test_users_task.py.
const TEST_ORG_LABELS: Record<string, string> = {
  local: "Sally's Soup Emporium",
  staging: "Simpler Grants E2E Automation Organization",
  grantor1: "Automatic staging Organization for UEI AUTOHQDCCHBY",
  grantor2: "Automatic staging Organization for UEI AUTOHQDCCHBY",
};

export const SUPPORTED_ENVS = [
  "local",
  "staging",
  "grantor1",
  "grantor2",
] as const;

export type SupportedEnvs = (typeof SUPPORTED_ENVS)[number];

const targetEnv = process.env.PLAYWRIGHT_TARGET_ENV || "local";

const testOrgLabel = TEST_ORG_LABELS[targetEnv];

const isLocal = targetEnv === "local";
const baseUrl =
  process.env.PLAYWRIGHT_BASE_URL || (isLocal ? "http://127.0.0.1:3000" : "");
const apiUrl =
  process.env.PLAYWRIGHT_API_URL || (isLocal ? "http://127.0.0.1:8080" : "");

// this does what it can to prevent the app from starting with mismatched target env and url variable assignments
if (!baseUrl || !apiUrl) {
  throw new Error(
    `PLAYWRIGHT_BASE_URL and PLAYWRIGHT_API_URL must be set when PLAYWRIGHT_TARGET_ENV=${targetEnv}`,
  );
}

if (SUPPORTED_ENVS.indexOf(targetEnv as SupportedEnvs) === -1) {
  throw new Error(
    `Unsupported PLAYWRIGHT_TARGET_ENV: ${targetEnv}. Allowed values: ${SUPPORTED_ENVS.join(", ")}`,
  );
}

// Environment for web server
const webServerEnv: Record<string, string> = Object.fromEntries(
  Object.entries({
    ...process.env,
    NEW_RELIC_ENABLED: "false", // disable New Relic for E2E
  }).filter(([, value]) => typeof value === "string"),
);

const playwrightEnv = {
  webServerEnv,
  baseUrl,
  apiUrl,
  targetEnv,
  testOrgLabel,
  isCi: process.env.CI,
  totalShards: process.env.TOTAL_SHARDS,
  currentShard: process.env.CURRENT_SHARD,
  // Added to the shard and worker index when picking a pooled test user, so
  // jobs that share an environment and a shard number get different users.
  // See utils/auth/sharded-test-user-utils.ts.
  userPoolOffset: process.env.E2E_USER_POOL_OFFSET,
  // Comma separated list of Playwright project (browser) names to run, e.g.
  // "Chrome". Unset means run every project defined for the target env.
  requestedProjects: process.env.PLAYWRIGHT_PROJECTS,
  clientSessionSecret:
    process.env.SESSION_SECRET_OVERRIDE || process.env.SESSION_SECRET,
  testUserEmail: process.env.STAGING_TEST_USER_EMAIL || "",
  testUserPassword: process.env.STAGING_TEST_USER_PASSWORD || "",
  testUserAuthKey: process.env.STAGING_TEST_USER_MFA_KEY || "",
  // API key for the "test user manager" whose credentials authorize
  // POST /v1/internal/e2e-token. A single variable set per environment by the
  // e2e composite action (local uses the committed local-manager-key; staging
  // injects its own secret value).
  testUserManagerApiKey: process.env.TEST_USER_MANAGER_API_KEY || "",
  // Flag indicating if the E2E environment has a virus scanner for infected file testing.
  // Enabled by default in all environments as the scan currently works in both local and Staging env;
  // can be explicitly disabled via E2E_INFECTED_FILE_SCANNER=false.
  hasInfectedFileScanner: process.env.E2E_INFECTED_FILE_SCANNER !== "false",
};

export default playwrightEnv;
