#!/usr/bin/env node
/**
 * Seed script: quickly create applications in a local test environment so
 * the paginated Application List view (workspace/applications) has enough
 * rows to exercise pagination - the list shows 25 applications per page, so
 * the default count of 30 produces two pages.
 *
 * Each application is created through the same API endpoint the frontend
 * uses to start an application (POST {API_URL}/applications/start).
 *
 * Usage:
 *   API_TOKEN=<your local JWT> SEED_COMPETITION_ID=<competition uuid> \
 *     node scripts/seed-applications.mjs
 *
 * Environment:
 *   API_URL             API base url (default http://localhost:8080)
 *   API_TOKEN           (required) bearer token for a local test user - use
 *                       the JWT from your own local login session
 *   SEED_COMPETITION_ID (required) competition to start applications against;
 *                       use a competition from your local seed data
 *   SEED_COUNT          how many applications to create (default 30)
 *   SEED_NAME_PREFIX    application name prefix (default "Pagination test")
 *
 * The applications belong to whichever user the token was issued for, so
 * log in as that user locally to see them in the Application List.
 */

const apiUrl = process.env.API_URL ?? "http://localhost:8080";
const token = process.env.API_TOKEN;
const competitionId = process.env.SEED_COMPETITION_ID;
const count = Number(process.env.SEED_COUNT ?? 30);
const namePrefix = process.env.SEED_NAME_PREFIX ?? "Pagination test";

if (!token) {
  console.error("API_TOKEN is required (a local test user's JWT).");
  process.exit(1);
}
if (!competitionId) {
  console.error("SEED_COMPETITION_ID is required.");
  process.exit(1);
}
if (!Number.isInteger(count) || count < 1) {
  console.error("SEED_COUNT must be a positive integer.");
  process.exit(1);
}

let created = 0;
for (let i = 1; i <= count; i++) {
  const response = await fetch(`${apiUrl}/applications/start`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      competition_id: competitionId,
      application_name: `${namePrefix} ${i}`,
    }),
  });
  if (!response.ok) {
    console.error(
      `Failed to create application ${i} of ${count}: ${response.status} ${await response.text()}`,
    );
    process.exit(1);
  }
  created++;
  console.log(`Created application ${created} of ${count}`);
}

console.log(
  `Done. ${created} applications created - open the Application List ` +
    `(workspace/applications) to see them paginated at 25 per page.`,
);
