# Email notification queue cutover

Email notifications are moving from the legacy in-line send in the [Email notifications task](https://github.com/HHS/simpler-grants-gov/blob/main/api/src/task/notifications/email_notification.py) (`flask task email-notifications`) to the notification queue, where a scheduled task queues each email in `api.notification_queue` and the [Notification processor](https://github.com/HHS/simpler-grants-gov/blob/main/api/src/task/notifications/process_notification_queue.py) sends it.

As decided in the ADR [Feature Flags for Email Notification Migration](../../../wiki/product/decisions/adr/2026-12-04-How-to-use-feature-flags-for-email-migration.md), each notification being migrated has two independent flags:

- **Legacy flag**: whether `email-notifications` sends the notification in-line.
- **Queue flag**: whether the notification's queue task adds it to `api.notification_queue`.

Neither flag depends on the other. Both can be on, both off, or either one on by itself.

## Notifications

| Notification | Legacy flag | Queue flag | Queue task |
| --- | --- | --- | --- |
| Saved search | `ENABLE_SEARCH_NOTIFICATIONS` | `ENABLE_SAVED_SEARCH_NOTIFICATION_QUEUE` | `saved-search-notification` |

When the legacy flag is off, `email-notifications` skips `SearchNotificationTask`. When the queue flag is off, `saved-search-notification` exits without searching, queuing or updating any saved search.

The queue task is scheduled in [scheduled_jobs.tf](https://github.com/HHS/simpler-grants-gov/blob/main/infra/api/app-config/env-config/scheduled_jobs.tf) on the same daily schedule and in the same environments as `email-notifications`: 11:40am eastern time during daylight savings time, 12:40pm during non-daylight savings.

## Flag values

| Environment | Legacy flag | Queue flag | Set in |
| --- | --- | --- | --- |
| dev | On | On | `dev.tf`, `infra-dev.tf` |
| staging | On | On | `staging.tf`, `infra-staging.tf` |
| prod | On | Off | `prod.tf` |
| training, sgg1-3, grantor1 | On | Off | Code defaults in [config.py](https://github.com/HHS/simpler-grants-gov/blob/main/api/src/task/notifications/config.py) |
| local | On | On | `api/local.env` |

The env files are under [infra/api/app-config](https://github.com/HHS/simpler-grants-gov/tree/main/infra/api/app-config). The legacy flag defaults to on and the queue flag defaults to off, so an environment that sets neither keeps today's behavior.

### Known limitation when both flags are on

Both paths find new matches the same way, and both update each saved search's `searched_opportunity_ids` when they run. When both are on, whichever path runs first sends the email and the second finds no new matches. Both run at the same time each day, so which path sends can change from day to day. To compare the two paths, check that each day's saved search emails went out through one path or the other, rather than expecting a pair of emails.

## Prod cutover

Change both flags in `prod.tf` in the same deploy. If the legacy flag is turned off in one deploy and the queue flag turned on in a later one, users get no saved search emails in between.

1. In [prod.tf](https://github.com/HHS/simpler-grants-gov/blob/main/infra/api/app-config/prod.tf), set:

    ```hcl
    ENABLE_SEARCH_NOTIFICATIONS            = "false"
    ENABLE_SAVED_SEARCH_NOTIFICATION_QUEUE = "true"
    ```

2. Merge and deploy. Avoid deploying while the 11:40am (12:40pm non-DST) run is in progress.
3. After the next scheduled run, confirm in New Relic that:
    - `saved-search-notification` logged `Queued saved search emails`
    - The notification processor logged `Sent notification email` for those queue rows
    - `email-notifications` no longer logs `Starting SearchNotificationTask`

Never leave both flags on in prod: both paths would send, and some users would get two emails.

## Prod rollback

Change both flags back in the same deploy:

1. In [prod.tf](https://github.com/HHS/simpler-grants-gov/blob/main/infra/api/app-config/prod.tf), set:

    ```hcl
    ENABLE_SEARCH_NOTIFICATIONS            = "true"
    ENABLE_SAVED_SEARCH_NOTIFICATION_QUEUE = "false"
    ```

2. Merge and deploy.
3. After the next scheduled run, confirm `email-notifications` logs `Starting SearchNotificationTask` and `saved-search-notification` logs `Saved search notification queue is disabled, skipping saved search emails`.

Emails that were already queued before the rollback are still sent by the notification processor.

## Local development

Both flags are on in `api/local.env`.

1. Run the api and load data into the search index: `make db-migrate && make setup-api-data && make run-logs`
2. In a separate tab, run the notification processor: `make start-notification-processor`
3. Log in to the local frontend, run a search that has results, and save it.
4. Make some results look new and make the saved search due:

    ```sql
    UPDATE api.user_saved_search
    SET searched_opportunity_ids = searched_opportunity_ids[3:],
        last_notified_at = now() - interval '1 day'
    WHERE name = '<your saved search name>';
    ```

5. Queue the email: `make run-saved-search-notification`
6. Open <http://localhost:8025> and ensure there is an email with the `search_updates` email tag.

To send it through the legacy path instead, repeat step 4 and run `make run-email-notifications`. To try a flag off, pass it to the task, for example:

```shell
docker compose run --rm -e ENABLE_SAVED_SEARCH_NOTIFICATION_QUEUE=false grants-api flask task saved-search-notification
```
