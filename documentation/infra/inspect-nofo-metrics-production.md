# Inspect NOFO metrics backfill in production

Use the **Inspect NOFO metrics backfill - production** workflow to preview the
September–December 2026 backfill for first-download and recorded-editing-time
metrics. It runs only reviewed `main` code against the active production task
definition and does not change production records or Constance switches.

## Before running

1. Confirm the NOFO service is healthy and no deployment is in progress.
2. Confirm scoped document-history preparation completed for events on or after
   September 1, 2026.
3. Keep `DOCUMENT_HISTORY_INDEX_ENABLED` and
   `BUILDER_METRICS_ACTIVE_TIME_ENABLED` disabled.

## Run and interpret

1. In GitHub, open **Actions → Inspect NOFO metrics backfill - production** and
   select **Run workflow** from `main`.
2. Wait for the aggregate `NOFO_METRICS_DRY_RUN` report. It includes only
   aggregate counts for potential first-download updates, full-history download
   events excluded because they belong to Bloomworks or staging accounts, and
   reporting-window candidates for correcting stored first-download endpoints.
   The full-history event count is not limited to the September--December
   backfill cohort. A candidate may not be changed if its row is missing or the
   timestamp changes during the command's recheck. The report also includes
   editing-time outcomes, missed triggers, NOFOs with no eligible saves, and
   invariant failures.
   Editing-time outcomes cover only NOFOs with already-persisted import and
   first-download timestamps; use the separate first-download update counts to
   identify records that the later write workflow must timestamp first.
3. Stop if the run fails, the History index is incomplete, or the report needs
   investigation. Do not use `--allow-incomplete-index`.

This workflow is inspection only. A separate reviewed decision and write
workflow are required before metrics records can be populated. It never enables
either feature switch.
