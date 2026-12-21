# Opportunity sync check

The [Opportunity sync check task](https://github.com/HHS/simpler-grants-gov/blob/main/api/src/task/opportunities/opportunity_sync_check_task.py) (`flask task opportunity-sync-check`) logs metrics on whether opportunities are in sync between simpler.grants.gov and grants.gov, so differences between the two systems can be found and monitored in New Relic.

The task currently logs that it ran and which grants.gov search API it is configured with. The comparison metrics are added to this task as they are implemented.

## Schedule

Every hour, on the hour.

| Environment | State |
| --- | --- |
| dev | Enabled |
| staging | Enabled |
| training | Enabled |
| prod | Enabled |
| sgg1, sgg2, sgg3, grantor1 | Disabled |

The schedule is configured in [scheduled_jobs.tf](https://github.com/HHS/simpler-grants-gov/blob/main/infra/api/app-config/env-config/scheduled_jobs.tf) under `opportunity-sync-check`.

## Configuration

| Environment variable | Description |
| --- | --- |
| `LEGACY_SEARCH_API_URL` | The grants.gov [search2 API](https://grants.gov/api/common/search2) to compare against. Required. |

`LEGACY_SEARCH_API_URL` is set per environment:

| Environment | `LEGACY_SEARCH_API_URL` |
| --- | --- |
| prod | `https://api.grants.gov/v1/api/search2` |
| training | `https://api.training.grants.gov/v1/api/search2` |
| staging | `https://api.test.grants.gov/v1/api/search2` |
| dev, sgg1, sgg2, sgg3 | `https://api.test.grants.gov/v1/api/search2` |

The default is set in [environment_variables.tf](https://github.com/HHS/simpler-grants-gov/blob/main/infra/api/app-config/env-config/environment_variables.tf), with overrides in [infra-training.tf](https://github.com/HHS/simpler-grants-gov/blob/main/infra/api/app-config/infra-training.tf) and [prod.tf](https://github.com/HHS/simpler-grants-gov/blob/main/infra/api/app-config/prod.tf). Locally it is set in `api/local.env`.

## Logs

Each run logs `Running opportunity sync check` with the `legacy_search_api_url` attribute. Like other tasks, it also logs `Starting OpportunitySyncCheckTask` and `Completed OpportunitySyncCheckTask in ... seconds`, and records a row in `api.job_log` with `job_type = 'OpportunitySyncCheckTask'`.

## Running locally

1. Run the database migrations so the job type exists locally: `make db-migrate`
2. Run the task: `make run-opportunity-sync-check`
3. Confirm the output includes `Running opportunity sync check` with your `legacy_search_api_url`, and ends with `Completed ECS task opportunity-sync-check` with `status=success`.
