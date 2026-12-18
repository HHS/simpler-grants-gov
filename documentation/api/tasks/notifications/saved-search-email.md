# Saved search

This email notification contains new opportunity listings that match one or more of a user's saved search queries. A user receives at most one email per run, which combines the new opportunities across all of their saved searches.

This email notification is sent by the [Saved search notification task](https://github.com/HHS/simpler-grants-gov/blob/main/api/src/task/notifications/search_notification.py), which runs as part of the [Email notifications ECS task](https://github.com/HHS/simpler-grants-gov/blob/main/api/src/task/notifications/email_notification.py) (`flask task email-notifications`). The email is sent directly while the task runs.

A [Saved search queue task](https://github.com/HHS/simpler-grants-gov/blob/main/api/src/task/notifications/saved_search_notification.py) (`flask task saved-search-notification`) builds the same email and enqueues it into `api.notification_queue` for the [Notification processor](https://github.com/HHS/simpler-grants-gov/blob/main/api/src/task/notifications/process_notification_queue.py) to send, like the [All new opportunities](./all-new-opportunities-email.md) email. It is not scheduled yet.

The opportunity listings in this email are rendered by the shared [`OpportunityNotificationContent.email_listing_html`](https://github.com/HHS/simpler-grants-gov/blob/main/api/src/task/notifications/opportunity_notification_content.py), the same as the All new opportunities email. Changes to how an opportunity is listed should be made there so every email stays consistent.

## Schedule

The email notifications task runs daily at 11:40am eastern time during daylight savings time. 12:40pm during non-daylight savings.

The saved search notification can be turned off with `ENABLE_SEARCH_NOTIFICATIONS=false`.

## How it works

For each saved search that is not deleted, whose `last_notified_at` is in the past, and whose user's email is not suppressed:

1. The saved search query is run against the search index (pagination is ignored, saved searches with the same query are only run once).
2. Opportunities in the top 25 results that are not in the saved search's `searched_opportunity_ids` are new.
3. `searched_opportunity_ids` is updated to the current results, whether or not there are new opportunities.

Users with at least one new opportunity get one email listing all of them. After a successful send, `last_notified_at` is updated on each saved search included in the email.

## How to subscribe

### Frontend

Logged-in users subscribe by saving a search. Run a search on the simpler.grants.gov search page and select **Save**. Saved searches are managed on the **Saved search queries** page, and deleting a saved search unsubscribes from it.

### API

API users can save a search through the [User save search](https://api.simpler.grants.gov/docs#/User%20v1%20-%20Internal%20Only/post_v1_users__user_id__saved_searches) API endpoint.

## Local development

### End-to-end
1. Run the api and load data into the search index: `make db-migrate && make setup-api-data && make run-logs`. Replace `run-logs` with `run` to run in background.
2. Log in to the local frontend, run a search that has results, and save it. When a search is saved, its current results are stored in `searched_opportunity_ids`, so nothing is new yet.
3. Make some results look new and make the saved search due by removing the first few results and moving `last_notified_at` back:

    ```sql
    UPDATE api.user_saved_search
    SET searched_opportunity_ids = searched_opportunity_ids[3:],
        last_notified_at = now() - interval '1 day'
    WHERE name = '<your saved search name>';
    ```

4. Run the email notifications task: `make run-email-notifications`
5. Open <http://localhost:8025> and ensure there is an email containing the `search_updates` email tag.

To send another email, repeat steps 3 and 4.

`make run-email-notifications` also runs the other email notifications. To only run the saved search notification:

```shell
docker compose run --rm \
  -e SYNC_SUPPRESSED_EMAILS=false \
  -e ENABLE_OPPORTUNITY_NOTIFICATIONS=false \
  -e ENABLE_CLOSING_DATE_NOTIFICATIONS=false \
  grants-api flask task email-notifications
```
