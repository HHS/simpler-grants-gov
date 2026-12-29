# Opportunity sync check

The [Opportunity sync check task](https://github.com/HHS/simpler-grants-gov/blob/main/api/src/task/opportunities/opportunity_sync_check_task.py) (`flask task opportunity-sync-check`) logs metrics on whether opportunities are in sync between simpler.grants.gov and grants.gov, so differences between the two systems can be found and monitored in New Relic.

The task compares the opportunities in the legacy database (`legacy.topportunity`) with ours (`api.opportunity`) and logs the results. Search API comparisons will be added to this task later.

## Schedule

Every hour, on the hour.

| Environment                | State    |
| -------------------------- | -------- |
| dev                        | Enabled  |
| staging                    | Enabled  |
| training                   | Enabled  |
| prod                       | Enabled  |
| sgg1, sgg2, sgg3, grantor1 | Disabled |

The schedule is configured in [scheduled_jobs.tf](https://github.com/HHS/simpler-grants-gov/blob/main/infra/api/app-config/env-config/scheduled_jobs.tf) under `opportunity-sync-check`.

## Configuration

| Environment variable    | Description                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------------- |
| `LEGACY_SEARCH_API_URL` | The grants.gov [search2 API](https://grants.gov/api/common/search2) to compare against. Required. |

`LEGACY_SEARCH_API_URL` is set per environment:

| Environment           | `LEGACY_SEARCH_API_URL`                          |
| --------------------- | ------------------------------------------------ |
| prod                  | `https://api.grants.gov/v1/api/search2`          |
| training              | `https://api.training.grants.gov/v1/api/search2` |
| staging               | `https://api.test.grants.gov/v1/api/search2`     |
| dev, sgg1, sgg2, sgg3 | `https://api.test.grants.gov/v1/api/search2`     |

The default is set in [environment_variables.tf](https://github.com/HHS/simpler-grants-gov/blob/main/infra/api/app-config/env-config/environment_variables.tf), with overrides in [infra-training.tf](https://github.com/HHS/simpler-grants-gov/blob/main/infra/api/app-config/infra-training.tf) and [prod.tf](https://github.com/HHS/simpler-grants-gov/blob/main/infra/api/app-config/prod.tf). Locally it is set in `api/local.env`.

## Logs

Each run logs `Running opportunity sync check` with the `legacy_search_api_url` attribute. Like other tasks, it also logs `Starting OpportunitySyncCheckTask` and `Completed OpportunitySyncCheckTask in ... seconds`, and records a row in `api.job_log` with `job_type = 'OpportunitySyncCheckTask'`.

### Database metrics

Database comparison metrics start with `db.`, to keep them apart from the search API metrics that will be added later. They are logged on the `Completed OpportunitySyncCheckTask` line and saved in `api.job_log.metrics`, like every task's metrics. They are also logged on an `Opportunity database sync check results` line, which adds `sync_cutoff`.

| Metric                                     | Meaning                                                                                                                       |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `db.legacy_opportunity_count`              | Rows in `legacy.topportunity`                                                                                                 |
| `db.simpler_opportunity_count`             | Rows in `api.opportunity`                                                                                                     |
| `db.opportunity_difference_count`          | Opportunities in one system but not the other: legacy-only plus simpler-only                                                  |
| `db.legacy_only_opportunity_count`         | In `legacy.topportunity` but not in `api.opportunity` (matched on `api.opportunity.legacy_opportunity_id`)                    |
| `db.legacy_only_likely_sync_lag_count`     | Legacy-only opportunities that are probably waiting for the next load-transform run (see below)                               |
| `db.simpler_only_opportunity_count`        | In `api.opportunity` but not in `legacy.topportunity`, not counting opportunities with `is_simpler_grants_opportunity = true` |
| `db.simpler_only_likely_sync_lag_count`    | Simpler-only opportunities that are probably waiting for the next load-transform run (see below)                              |
| `db.legacy_test_agency_opportunity_count`  | Legacy opportunities whose `owningagency` is a test agency in `api.agency`                                                    |
| `db.simpler_test_agency_opportunity_count` | Simpler opportunities whose `agency_code` is a test agency in `api.agency`                                                    |

Legacy has no test agency flag, so both test agency counts use the `is_test_agency` flag that the agency transform sets on `api.agency` from `TEST_AGENCY_PREFIXES`.

### Sync lag

Load-transform copies legacy changes into our database every 15 minutes, so some differences are only waiting for the next run. Each run starts by loading the legacy rows that were created or updated before that moment. The task finds the most recent completed `TransformOracleDataTask` in `api.job_log`, and the `LoadOracleDataTask` that ran before it. That load's start time, in US Eastern time to match legacy timestamps, is the `sync_cutoff`.

- **Legacy-only** opportunities count as likely sync lag if their `last_upd_date` (or `created_date` when that is empty) is after `sync_cutoff`.
- **Simpler-only** opportunities count as likely sync lag if they are still in `staging.topportunity`. That means they came from legacy and were deleted there, and the delete hasn't reached `api.opportunity` yet. Simpler-only opportunities that were never in `staging.topportunity` didn't come from legacy. In dev, staging and training these include the test opportunities that `build-automatic-opportunities` creates every day.

If no completed load-transform run is found, the task logs a warning, `sync_cutoff` is empty, and nothing counts as sync lag.

### Individual differences

Each difference is logged on its own line so it can be looked up:

| Message                                           | Attributes                                                           |
| ------------------------------------------------- | -------------------------------------------------------------------- |
| `Opportunity exists in legacy but not in simpler` | `legacy_opportunity_id`, `legacy_last_changed`, `is_likely_sync_lag` |
| `Opportunity exists in simpler but not in legacy` | `opportunity_id`, `legacy_opportunity_id`, `is_likely_sync_lag`      |

The task logs at most 100 of these per direction, starting with the ones that sync lag doesn't explain. If there are more, it logs `Too many opportunity differences to log individually` with `difference_type`, `total_count` and `logged_count`. The counts always include every difference.

## Running locally

Locally the `legacy` tables are plain Postgres tables instead of foreign tables, and the task fails if they don't exist.

1. Run the database migrations so the job type exists locally: `make db-migrate`
2. Create the local `legacy` tables: `make setup-foreign-tables`
3. Fill them with test data: `make seed-local-legacy-tables`
4. Copy that data into `api.opportunity`: `make cmd args="data-migration load-transform --load --transform --no-set-current --no-store-version --no-sync-to-index"`
5. Run the task: `make run-opportunity-sync-check`
6. Confirm the output includes `Running opportunity sync check` with your `legacy_search_api_url`, and an `Opportunity database sync check results` line whose `db.` metrics show no differences. It should end with `Completed ECS task opportunity-sync-check` and `status=success`.

To see differences, add a row to `legacy.topportunity` or delete one, then run the task again without running load-transform. Both show up with `is_likely_sync_lag=True`. Run load-transform again and they go away.

Opportunities created by `make db-seed-local` are written directly to `api.opportunity`, so they show up as simpler-only.
