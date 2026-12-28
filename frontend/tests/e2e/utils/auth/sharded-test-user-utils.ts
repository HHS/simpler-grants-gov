/**
 * Gives each concurrently-running E2E process its own "primaryOrgAdmin", so
 * two tests that create or change applications as "the org admin" don't
 * collide, and per-user limits (such as the API's pending file upload rate
 * limit) are spread across users.
 *
 * A process's slot in the pool is
 *
 *   E2E_USER_POOL_OFFSET + (CURRENT_SHARD - 1) + TEST_PARALLEL_INDEX
 *
 * taken modulo the pool size. Each term separates one source of concurrency:
 *
 *  - Local/CI (ci-frontend-e2e.yml): each shard has its own database, and
 *    Playwright runs up to 10 workers per shard. TEST_PARALLEL_INDEX
 *    (0-based) is unique per running worker.
 *  - Staging (e2e-deployed-env.yml): six Chrome shards and one Mobile chrome
 *    job share one environment, each with one worker, so
 *    TEST_PARALLEL_INDEX is always 0. CURRENT_SHARD separates the Chrome
 *    shards (slots 0-5). The mobile job is also shard 1 of its own run, so
 *    the workflow passes E2E_USER_POOL_OFFSET=6 to move it to slot 6.
 *
 * Slots only stay unique while the number of concurrent processes is no
 * larger than the pool. Raising the staging shard or worker count past 10
 * means adding users to the setup-e2e-test-users API task and to the pool
 * below.
 */

import playwrightEnv, { type SupportedEnvs } from "tests/e2e/playwright-env";
import { getTestUserId } from "tests/e2e/utils/auth/test-users";

// Identities equivalent to "primaryOrgAdmin" (same org, same agency, same
// roles), one per concurrent process.
const PRIMARY_ORG_ADMIN_POOL_IDS: Partial<Record<SupportedEnvs, string[]>> = {
  // Matches E2E_PRIMARY_ORG_ADMIN_POOL_USER_IDS in api/tests/lib/seed_e2e.py.
  // Index 0 is the local primaryOrgAdmin. Covers the default of 10 workers.
  local: [
    getTestUserId("primaryOrgAdmin"),
    "f25c7491-7ebc-4f4f-8de6-3ac0594d9c64",
    "f35c7491-7ebc-4f4f-8de6-3ac0594d9c65",
    "f45c7491-7ebc-4f4f-8de6-3ac0594d9c66",
    "f55c7491-7ebc-4f4f-8de6-3ac0594d9c67",
    "f65c7491-7ebc-4f4f-8de6-3ac0594d9c68",
    "f75c7491-7ebc-4f4f-8de6-3ac0594d9c69",
    "f85c7491-7ebc-4f4f-8de6-3ac0594d9c6a",
    "f95c7491-7ebc-4f4f-8de6-3ac0594d9c6b",
    "fa5c7491-7ebc-4f4f-8de6-3ac0594d9c6c",
  ],
  // Matches E2E_POOL_USER_IDS in
  // api/src/task/e2e/setup_e2e_test_users_task.py, which creates these users
  // as org admins of the dedicated "Simpler Grants E2E Automation
  // Organization" (playwrightEnv.testOrgLabel). Slots 0-6 are in use; 7-9
  // are spare.
  staging: [
    "be76fdb3-9305-414f-a42d-bb72a8691819",
    "f3b71d61-4982-493a-a245-005b767ced32",
    "22d9a630-1850-4a2b-8850-037732fe7f9b",
    "6fd21eb8-80c8-4a0b-9049-938cd43311b1",
    "311e2e67-e8d3-43c4-a16c-7a488459decf",
    "953ab962-fdfd-4ad4-a61d-6f28e4b17d9a",
    "d8452acb-1822-45aa-a6a6-36a3b5785526",
    "43b1e003-b79c-4b4f-9191-c50956e982b9",
    "4e0e6e56-0fe7-49ee-9f64-767dd8c70cd6",
    "34474a90-d3b7-4fa9-92a6-932987c601dc",
  ],
  // The grantor environments have not been given a pool, so every process
  // shares the one primaryOrgAdmin.
  grantor1: [getTestUserId("primaryOrgAdmin")],
  grantor2: [getTestUserId("primaryOrgAdmin")],
};

function parseNonNegativeInt(value: string | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
}

/**
 * 0-based shard index. CURRENT_SHARD (set from the workflow's shard matrix) is
 * 1-based when present; unset is treated as shard 0.
 */
function getShardIndex(): number {
  const current = parseNonNegativeInt(playwrightEnv.currentShard);
  return current > 0 ? current - 1 : 0;
}

/**
 * Extra slots to skip, set per job by e2e-deployed-env.yml so jobs that share
 * an environment but have the same shard number (Chrome shard 1 and the
 * mobile job) get different users. 0 when unset.
 */
function getPoolOffset(): number {
  return parseNonNegativeInt(playwrightEnv.userPoolOffset);
}

/**
 * 0-based index of the currently-running worker among the workers active
 * in this run. 0 when unset (e.g. workers=1, or outside a Playwright
 * worker process).
 */
function getParallelIndex(): number {
  return parseNonNegativeInt(process.env.TEST_PARALLEL_INDEX);
}

/**
 * Returns the user id to use for "primaryOrgAdmin" in the current process:
 * a different pooled identity per concurrent worker, shard and job, or the
 * single primaryOrgAdmin where the environment has no pool.
 */
export function getShardedPrimaryOrgAdminId(): string {
  const envKey = playwrightEnv.targetEnv as SupportedEnvs;
  const pool = PRIMARY_ORG_ADMIN_POOL_IDS[envKey];
  const fallback = getTestUserId("primaryOrgAdmin");

  if (!pool || pool.length === 0) {
    return fallback;
  }

  const poolIndex =
    (getPoolOffset() + getShardIndex() + getParallelIndex()) % pool.length;
  return pool[poolIndex] ?? fallback;
}
