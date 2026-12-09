# Backfill NOFO metrics in production

Use the **Backfill NOFO metrics - production** workflow only after reviewing a
successful **Inspect NOFO metrics backfill - production** run for the
September--December 2026 reporting window. It applies the reviewed metrics
backfill against the active production task definition and never enables a
Constance switch.

## Before running

1. Confirm the NOFO service is healthy and no deployment is in progress.
2. Confirm scoped document-history preparation completed for events on or after
   September 1, 2026.
3. Review the latest successful inspection report and obtain an explicit
   decision to apply its expected timestamp changes.
4. Keep `DOCUMENT_HISTORY_INDEX_ENABLED` and
   `BUILDER_METRICS_ACTIVE_TIME_ENABLED` disabled.

## Run and interpret

1. In GitHub, open **Actions → Backfill NOFO metrics - production** and select
   **Run workflow** from `main`.
2. Choose `apply`. The default `review` option skips the write job.
3. The workflow first runs a lock-free active-time dry run to verify the
   History index and active-time invariants before any write. It then writes
   first-download timestamps and runs the active-time backfill in that order.
4. Wait for the aggregate `NOFO_METRICS_WRITE` report. Record the full-history
   count of Bloomworks or staging download events excluded, and the
   reporting-window candidates for correcting stored first-download endpoints.
   The excluded-event count is not limited to the September--December backfill
   cohort. Candidates are not completed corrections: a candidate can be skipped
   if its row is missing or the timestamp changes during the command's recheck.
   Also record active-time outcomes, missed triggers and invariant failures.
   Stop if the run fails, the History index is incomplete, or invariants fail.
   Do not use `--allow-incomplete-index`.

The result is a data backfill only. Review its aggregate report before a
separate decision to enable `BUILDER_METRICS_ACTIVE_TIME_ENABLED`. Keep
`DOCUMENT_HISTORY_INDEX_ENABLED` disabled: scoped history preparation does not
establish global index completeness.
