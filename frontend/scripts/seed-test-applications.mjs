#!/usr/bin/env node
/**
 * Quickly seed test applications into a local Simpler Grants environment so
 * the paginated Application List (/workspace/applications) can be manually
 * tested without hand-creating rows one at a time.
 *
 * What it does:
 *   1. Creates SEED_COUNT applications (default 30, i.e. two pages at the
 *      25-per-page size used by the applications list) for the user that
 *      API_TOKEN belongs to, through POST /alpha/applications/start — the
 *      same endpoint the "Start application" flow uses.
 *   2. Verifies the seed by reading the user's application list back
 *      (POST /v1/users/:user_id/applications) and prints the pagination
 *      totals, so you know exactly how many pages to expect in the UI.
 *
 * Prerequisites (local environment):
 *   - API and frontend running locally (docker compose up / make dev)
 *   - `make db-seed-local` has been run, which provides the forms and
 *     competitions this script applies against
 *   - You are logged in locally through the mock OAuth screen (the login
 *     name you type becomes the user), and you export that session's JWT
 *   - SEED_COMPETITION_ID is a competition id from your local seed data
 *     (printed by the seed script, or visible in the opportunity URLs)
 *
 * Usage:
 *   API_TOKEN=<your-JWT> SEED_COMPETITION_ID=<uuid> \
 *     node scripts/seed-test-applications.mjs
 *
 * Environment:
 *   API_URL              API base URL (default http://localhost:8080)
 *   API_TOKEN            (required) bearer JWT of the local test user
 *   SEED_COMPETITION_ID  (required) competition UUID to start applications against
 *   SEED_COUNT           applications to create (default 30)
 *   SEED_NAME_PREFIX     application name prefix (default "Pagination test")
 */

const API_URL = process.env.API_URL ?? "http://localhost:8080";
const API_TOKEN = process.env.API_TOKEN;
const competitionId = process.env.SEED_COMPETITION_ID;
const seedCount = Number(process.env.SEED_COUNT ?? 30);
const namePrefix = process.env.SEED_NAME_PREFIX ?? "Pagination test";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

if (!API_TOKEN) {
  console.error("API_TOKEN is required: a bearer JWT from your local login session.");
  process.exit(1);
}
if (!competitionId || !UUID_RE.test(competitionId)) {
  console.error(
    "SEED_COMPETITION_ID is required and must be a competition UUID " +
      "(see the output of `make db-seed-local`).",
  );
  process.exit(1);
}
if (!Number.isInteger(seedCount) || seedCount < 1) {
  console.error("SEED_COUNT must be a positive integer.");
  process.exit(1);
}

const authHeaders = {
  Authorization: `Bearer ${API_TOKEN}`,
  "Content-Type": "application/json",
};

/** Every 10th application gets a deliberately long name so the table's
 *  responsive-header/truncation behavior can be eyeballed while testing. */
const applicationName = (index) =>
  index % 10 === 0
    ? `${namePrefix} ${index} — an extremely long application name used to exercise responsive table headers and truncation`
    : `${namePrefix} ${index}`;

const postJson = async (path, body) => {
  const resp = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify(body),
  });
  const json = await resp.json().catch(() => null);
  if (!resp.ok) {
    const detail = json?.errors?.[0]?.message ?? json?.message ?? resp.statusText;
    throw new Error(`POST ${path} -> ${resp.status}: ${detail}`);
  }
  return json;
};

// --- 1. Create the applications -------------------------------------------
let created = 0;
const failures = [];

for (let i = 1; i <= seedCount; i++) {
  try {
    await postJson("/alpha/applications/start", {
      competition_id: competitionId,
      application_name: applicationName(i),
    });
    created += 1;
  } catch (err) {
    failures.push({ index: i, error: err.message });
  }
  if (i % 5 === 0 || i === seedCount) {
    console.log(`Created ${created}/${seedCount} applications…`);
  }
}

if (failures.length > 0) {
  console.error(`\n${failures.length} application(s) failed to create:`);
  for (const f of failures.slice(0, 5)) {
    console.error(`  #${f.index}: ${f.error}`);
  }
  if (failures.length > 5) console.error(`  …and ${failures.length - 5} more`);
}

// --- 2. Verify via the paginated list endpoint ----------------------------
const userId = (() => {
  try {
    const payload = API_TOKEN.split(".")[1];
    return JSON.parse(Buffer.from(payload, "base64url").toString()).sub;
  } catch {
    return null;
  }
})();

if (userId && created > 0) {
  try {
    const json = await postJson(`/v1/users/${userId}/applications`, {
      pagination: {
        page_offset: 1,
        page_size: 25,
        sort_order: [{ order_by: "created_at", sort_direction: "descending" }],
      },
    });
    const info = json.pagination_info;
    if (info) {
      console.log(
        `\nSeed verified: ${info.total_records} total applications, ` +
          `${info.total_pages} page(s) at 25 per page.`,
      );
      console.log("Log in locally as this user and open /workspace/applications.");
    }
  } catch (err) {
    console.error(`\nSeed created, but verification failed: ${err.message}`);
  }
} else if (created > 0) {
  console.log(`\nCreated ${created} applications (user id could not be read from the token; skipped verification).`);
}

process.exit(failures.length > 0 || created === 0 ? 1 : 0);