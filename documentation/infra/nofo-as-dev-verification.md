# Verify one Announcement Services Word delivery in DEV

[Builder #1302](https://github.com/HHS/simpler-grants-pdf-builder/issues/1302)
follows the [machine role setup](https://github.com/HHS/simpler-grants-gov/issues/13590).
This is a manual test of one approved test object, **not** an acknowledgement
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

1. Confirm the [operating boundary](https://github.com/HHS/simpler-grants-pdf-builder/issues/952)
   and that the partner has granted the DEV task role access to the test
   object. Use non-sensitive test data only, in the agreed DEV region:
   a single `incoming/check.docx`-style key without subfolders, up to 15 MiB.
   Confirm SSE-S3; customer-managed KMS keys require separate review.
   Obtain the exact key, ETag and expected SHA-256 privately from the test
   owner. Compute the digest from the original bytes, not from the ETag.
2. An authorized operator provisions two parameters in the NOFO DEV account:
   - `/nofos/infra-dev/as-verification/object-arn` (String): the exact
     non-sensitive test object ARN, e.g. `arn:aws:s3:::example-fixture/incoming/check.docx`.
     This value is visible in IAM and Terraform state. No wildcards.
   - `/nofos/infra-dev/as-verification/source` (SecureString, default SSM key):
     a JSON object with string fields `bucket`, `key`, `etag` (bare, no
     embedded quotes) and `sha256` (lowercase hex). Use the same bucket and
     key as the ARN. Only ECS injects the private input into the container.
3. In a reviewed DEV configuration change set `verify_incoming_object = true`
   in `announcement_services_exchange` in `infra/nofos/app-config/infra-dev.tf`.
   Leave the general exchange bucket unset. Check the plan for a single
   GetObject grant, no general exchange policy and no production changes.
   Confirm the deploy role can launch the dedicated task and pass only the
   required roles for this test. Apply through the normal deployment process.
   With verification off there is no task revision to launch.

## Run and close out

From Actions on `main`, run **Verify one Announcement Services Word delivery - dev**.
There are no workflow inputs. The launcher uses the private DEV service network
and the exact verification task revision in Terraform state. A successful exit
means the conditional read and size and digest checks passed, not that the file
was scanned or is safe to import. Confirm the source is unchanged separately
with the partner. Record the run link, date, release and outcome in #1302;
keep identifiers, notifications and file contents private.
Report file structure separately. Follow the [Builder structure check](https://github.com/HHS/simpler-grants-pdf-builder/blob/main/documentation/integrations/announcement-services/AUTOMATED_WORD_RETRIEVAL.md#check-word-structure-separately)
only with approved test copies. The task does not retain a file for import.

On failure or cancellation, verify the task has stopped in ECS before retrying.
If the account is wrong, check the DEV workflow role. For Terraform failures,
check state access and whether the reviewed opt-in was applied. If the task
stopped without verified success, inspect the deployed image, parameter names,
role grants and source pin privately.
A nonzero exit alone cannot establish why a negative test failed. Do not fall
back to an unpinned read or broaden access. For a changed source, agree a new
test fixture with the partner. Never run this against a live submission.

After testing, turn the DEV flag off and apply. Verify removal of the test
grant and task, then have the operator retire the test parameters. The partner
owns source cleanup. Production and scheduled import require separate approval.
