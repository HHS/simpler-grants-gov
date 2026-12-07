# Feature Flags for Email Notification Migration

* **Status:** Active
* **Last Modified:** 2026-12-07
* **Related Issue:** \[#{issue number}]\(https://github.com/HHS/simpler-grants-gov/issues/{issue number})
* **Deciders:** DiscO team
* **Tags:** notifications, email, feature-flags, migration

## Context and Problem Statement

The "all new opportunities" email notification was built on a new queue-based system: a scheduled job adds rows to the `notification_queue` table, and a separate, always-on email sender processes them. Our other email notifications still go out through the legacy batch notification task (`email_notification.py`). That includes saved search, saved opportunity, closing date and organization saved opportunity emails.

We want to move each remaining notification onto the queue. Before we turn off a legacy path, we need confidence that the queue sends the same emails to the same users. We also need to change behavior per environment without a code deploy. In prod, a user must never get the same email twice and must never miss one.

How should we use feature flags to control this migration across environments?

## Decision Drivers

* In prod, users must not get duplicate emails because both the legacy and queue paths are sending.
* In lower environments, we need to run both paths at the same time and compare their output to confirm the queue works correctly.
* We need to turn each migrated notification on, off or back to legacy on its own in prod, without affecting other notifications.
* Rollback should be a configuration change, not a code revert and deploy.
* More than one migration may be in progress at once, so the approach should not force us to finish one before starting the next.

## Options Considered

* **Option 1:** One crossover flag, rolled out one notification at a time
* **Option 2:** Two shared flags (legacy and queue), rolled out one notification at a time
* **Option 3:** Two flags per notification (legacy and queue), supporting serial or parallel rollout

## Decision Outcome

Chosen option: **Option 3, two flags per notification**. It is the only option that lets us run both paths side by side in lower environments, flip prod from legacy to queue for one notification at a time, and roll back quickly if a problem comes up.

Each migrated notification gets:

* A **legacy flag**: the existing `ENABLE_<TYPE>_NOTIFICATIONS` setting that controls whether the legacy task sends this notification.
* A **queue flag**: a new `ENABLE_<TYPE>_NOTIFICATION_QUEUE` setting (or the equivalent EventBridge schedule state) that controls whether this notification is added to `notification_queue`.

Expected flag states by environment:

| Stage | Legacy flag | Queue flag | Where |
| --- | --- | --- | --- |
| Before migration | On | Off | All environments |
| Validation | On | On | Lower environments only. Compare output from both paths. |
| Cutover | Off | On | Prod, after validation passes |
| Rollback | On | Off | Prod, if the queue path has issues |
| Cleanup | Removed | Removed (always on) | After the queue path is stable in prod |

### Positive Consequences

* Each notification can be validated, cut over and rolled back on its own schedule.
* Lower environments can run both paths at once to compare recipients and content before prod changes.
* Rollback in prod is a config change + redeployment of the backend ECS cluster, with no code revert.
* Several notifications can migrate in parallel, which is faster than going one at a time.
* We extend the existing `ENABLE_*_NOTIFICATIONS` pattern instead of introducing a new mechanism.

### Negative Consequences

* More flags to manage: two per notification while the migration is in progress.
* If both flags are on in prod, users get duplicate emails. Prod configuration needs review to make sure the two flags for a notification are never both on there.
* If both flags are off, users get nothing for that notification, so cutover needs to change both flags in the same deploy.
* Follow-up work: remove the legacy flags, the queue flags and the legacy code paths after each migration is stable.

## Pros and Cons of the Options

### Option 1: One crossover flag, rolled out one notification at a time

One flag per environment chooses where emails go: legacy (off) or queue (on). Notifications migrate one at a time behind it.

* **Pros**
  * Good, because the legacy and queue paths can never send at the same time, so prod duplicates are impossible.
  * Good, because there are the fewest flags to manage.
* **Cons**
  * Bad, because we can't run both paths together in lower environments to compare results.
  * Bad, because notifications must migrate one after another, which slows the overall migration.
  * Bad, because rolling back one notification may affect others that already share the flag.

### Option 2: Two shared flags, rolled out one notification at a time

One legacy flag and one queue flag are shared by whichever notification is currently migrating.

* **Pros**
  * Good, because both paths can run together in lower environments for comparison.
  * Good, because there are fewer flags than with Option 3.
* **Cons**
  * Bad, because only one notification can migrate at a time.
  * Bad, because the flags don't map to a single notification, so it's harder to tell what a given flag state means and harder to roll back one notification after the next migration starts.
  * Bad, because duplicates are still possible in prod if both flags are on.

### Option 3: Two flags per notification

Each notification has its own legacy flag and queue flag.

* **Pros**
  * Good, because both paths can run together in lower environments for comparison.
  * Good, because each notification can be cut over or rolled back without affecting the others.
  * Good, because notifications can migrate one at a time or in parallel.
  * Good, because it builds on the existing per-notification `ENABLE_*_NOTIFICATIONS` flags.
* **Cons**
  * Bad, because there are the most flags to manage and remove later.
  * Bad, because duplicates are possible in prod if both flags for a notification are on, so prod config needs a guard or careful review.

## Links

* [Notification task config](../../../../../api/src/task/notifications/config.py)
* [New opportunity notification (queue-based)](../../../../../api/src/task/notifications/new_opportunity_notification.py)
* [Scheduled jobs config](../../../../../infra/api/app-config/env-config/scheduled_jobs.tf)
