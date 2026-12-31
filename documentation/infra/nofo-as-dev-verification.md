# Verify Announcement Services Word samples in DEV

[Builder #1302](https://github.com/HHS/simpler-grants-pdf-builder/issues/1302)
follows the [machine role setup](https://github.com/HHS/simpler-grants-gov/issues/13590).
This is a manual test of two approved DEV samples, **not** an acknowledgement
of a submission. It does not list, import, copy back, delete or schedule work.
No personal bucket login or access keys go into GitHub. Merging changes
under `infra/nofos/` triggers the normal DEV deployment. It does not launch
this test, and access for the test defaults to off.

## Deployment order

1. Builder maintainers merge [#1486](https://github.com/HHS/simpler-grants-pdf-builder/pull/1486)
   first and verify that the DEV image contains the command.
2. Infrastructure maintainers merge [#13986](https://github.com/HHS/simpler-grants-gov/pull/13986)
   with verification off. Wait for the normal DEV deployment. Neither merge
   reads an object or starts the verification task.
3. Only after the prerequisites below, review and apply a separate opt-in.
   An authorized DEV operator runs the check and coordinates removal of access.

## Before the run

1. Do not enable shared connectivity until [#952](https://github.com/HHS/simpler-grants-pdf-builder/issues/952)
   permits this test. Confirm both samples are approved synthetic data and
   the partner has granted the DEV task role read access in the agreed region.
2. An authorized operator sets one SSM String parameter in DEV:
   `/nofos/infra-dev/as-verification/source`. Use the common part of the
   object ARN, e.g. `arn:aws:s3:::example-fixture/incoming/SAMPLE` without
   the version suffix. Use a non-sensitive identifier; it is visible in
   Terraform state and IAM. No wildcards or subfolders. ECS injects the same
   parameter as `AS_VERIFY_SOURCE`. Keep real identifiers out of GitHub.
3. In a reviewed DEV configuration change set `verify_incoming_object = true`
   in `announcement_services_exchange` in `infra/nofos/app-config/infra-dev.tf`.
   Leave the general exchange bucket unset. Check the plan for GetObject
   on exactly the two ARNs ending in `_v7.docx` and `_v8.docx`, no general exchange policy and no production changes.
   Confirm the deploy role can launch the dedicated task and pass only the
   required roles for this test. Apply through the normal deployment process.
   With verification off there is no task revision to launch.

## Run and close out

From Actions on `main`, run **Verify Announcement Services Word samples - dev**.
There are no workflow inputs. The launcher uses the private DEV service network
and the exact verification task revision in Terraform state. For each key the task
checks SSE-S3, size (1 byte through 15 MiB) and ETag with HeadObject, then
reads with If-Match and checks the byte count. Both must pass. SHA-256 is
computed locally, not compared against an independent original. This does
not establish scan status, Word structure or readiness to import.
Record the run link, date, release and outcome in #1302;
keep identifiers, notifications and file contents private.
Report file structure separately. Follow the [Builder structure check](https://github.com/HHS/simpler-grants-pdf-builder/blob/main/documentation/integrations/announcement-services/AUTOMATED_WORD_RETRIEVAL.md#check-word-structure-separately)
only with approved test copies. The task does not retain a file for import.

On failure or cancellation, verify the task has stopped in ECS before retrying.
If the account is wrong, check the DEV workflow role. For Terraform failures,
check state access and whether the reviewed opt-in was applied. If the task
stopped without verified success, inspect the deployed image, the parameter name,
role grants and sample metadata privately.
A nonzero exit alone cannot establish why a negative test failed. Do not fall
back to an unpinned read or broaden access. For a changed source, agree a new
test fixture with the partner. Never run this against a live submission.

After testing, turn the DEV flag off and apply. Verify removal of the test
grant and task, then have the operator retire the test parameter. The partner
owns source cleanup. Production and scheduled import require separate approval.
