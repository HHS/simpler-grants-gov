# Automate setup-foreign-tables

- Status: proposed
- Deciders: TBD
- Date: 2026-12-28
- Ticket: [#7667](https://github.com/HHS/simpler-grants-gov/issues/7667)

## Context and Problem Statement

The API reads Grants.gov's Oracle database through Postgres foreign tables in the `legacy` schema. Each foreign table is generated from a model in [`api/src/db/models/foreign`](../../../api/src/db/models/foreign) by [`setup-foreign-tables`](../../../api/src/data_migration/setup_foreign_tables.py), which runs `CREATE FOREIGN TABLE IF NOT EXISTS` for every model. Alembic ignores the `legacy` schema, so `db-migrate` never creates or changes these tables.

Today someone has to run the command by hand in each environment after the code that needs the table is deployed:

```sh
make release-run-setup-foreign-tables APP_NAME=api ENVIRONMENT=<environment>
```

That needs AWS access and Terraform set up locally, and it is easy to forget. The project has opened tickets whose only purpose was to run it: #4480 and #4481 (tcompetition), #6807 (tcertificates), #7201 and #7258 (legacy user tables). Until it runs, any job that reads the new table fails. For example, `daily-application-submission-counts` reads `legacy.v_all_applications`, added in #12988.

There is a second, quieter problem. Because the statement is `IF NOT EXISTS`, the command does nothing for a table that already exists. A change to an existing model (a column type, nullability, a new column, or an option such as `strip_zeros`) never reaches the database unless someone drops the foreign table by hand in every environment first. #12349 says so directly: the change "is a no-op for any environment where the foreign table already exists". #10884, #6046 and #7361 also changed existing foreign table definitions.

The 18 foreign tables hold no data; they only describe the Oracle tables. Dropping and recreating one loses nothing.

Questions from the ticket:

1. When should the command run: every deploy, only when the models change, by manual dispatch, or a mix?
2. Should it be part of the database migrations workflow or separate?
3. Does it need manual approval in production?
4. Can we detect when the foreign table models change?

## Decision Drivers

- No step that depends on someone remembering it
- Tables exist before the code that reads them goes live
- Changes to existing tables are applied, not only new tables
- No new credentials, IAM roles or workflows if possible
- A missing Oracle connection in one environment must not block API deploys

## Considered Options

1. Run on every deploy, inside `db-migrate`
2. Run on every deploy, as a separate step in `database-migrations.yml`
3. Run only when the foreign table models change
4. Manual `workflow_dispatch` workflow

## Decision Outcome

Chosen option: **1. Run on every deploy, inside `db-migrate`**, and recreate any foreign table whose definition has changed.

`db-migrate` already runs in every environment on every API deploy, before the new service version is rolled out. It runs in the same ECS task, from the same image, with the same migrator IAM role and `DB_USER=migrator` that [`bin/run-setup-foreign-tables`](../../../bin/run-setup-foreign-tables) uses. It also already runs one idempotent step that isn't an Alembic migration: [`sync_lookup_values()`](../../../api/src/db/migrations/run.py). Adding foreign table setup after it needs no new workflow, role or secret, and guarantees the tables exist before new code that reads them is deployed.

The work has two parts:

**Create missing tables on every deploy.** After the Alembic upgrade and lookup sync, `db-migrate` runs the same statements `setup-foreign-tables` runs today. This adds 18 `CREATE ... IF NOT EXISTS` statements to a task that is already running. If the `grants` foreign server does not exist in the database, the step logs a warning and skips instead of failing, so an environment without an Oracle connection, or one whose server is being rebuilt as in #13148 to #13150, can still deploy. `CREATE FOREIGN TABLE` does not connect to Oracle, so Oracle being down cannot fail the deploy. Any other error fails `db-migrate`, which stops the deploy before the service is updated, as a failed migration does today.

**Recreate tables whose definition changed.** When the table is created, store a hash of its generated DDL in a comment on it (`COMMENT ON FOREIGN TABLE`). On each run, compare the stored hash with the hash of the DDL the model generates now. If they differ, drop and recreate the table and its comment in one transaction, so readers wait briefly on the lock instead of seeing the table disappear. This catches every kind of change, because anything that changes the definition changes the DDL, and it needs no catalog comparison code.

- Only real foreign tables (`relkind = 'f'`) are recreated. Locally, `IS_LOCAL_FOREIGN_TABLE=true` makes these plain Postgres tables that can hold seeded data, so they are never dropped.
- Recreated tables keep the app user's access: the migrator owns the `legacy` schema's tables, and default privileges grant `app` access to new ones (#10301). No migration creates a view on a `legacy` table, so nothing blocks the drop.
- Set a `lock_timeout` so a long-running load-transform query cannot hold the deploy indefinitely. On timeout, fail with the table's name; re-running the deploy is the fix.
- No existing table has a comment yet, so the first run recreates all 18 once. That also applies any changes that were never applied by hand. Roll it out to dev and staging first and check the next load-transform run.

Keep `make release-run-setup-foreign-tables` as a manual fallback.

### Answers to the ticket's questions

1. **When:** every deploy. It costs almost nothing inside a task that already runs, and it makes the database match the code without anyone deciding whether it is needed.
2. **Where:** inside `db-migrate`, not as a separate workflow step. See option 2 below.
3. **Production approval:** none beyond what exists. Production deploys only happen through a deliberate release (`cd-release.yml`), and that release already runs Alembic migrations in production with no extra approval. Creating or recreating a foreign table changes no data, so it carries less risk than the migrations that already run.
4. **Detecting changes:** compare against the database on each run, not against the code diff. See option 3 below.

### Positive Consequences

- No more tickets to run a command after a merge.
- Tables exist before the code that reads them is deployed.
- Changes to existing models reach every environment without manual `DROP FOREIGN TABLE` steps.
- Tables dropped as a side effect of rebuilding the foreign server come back on the next deploy.

### Negative Consequences

- An unexpected error creating a foreign table blocks the API deploy, the same as a failing migration.
- A deploy that changes a foreign table briefly locks it and can wait on a running load-transform query, up to the lock timeout.
- The first rollout of recreation recreates all 18 tables once.

## Pros and Cons of the Options

### 1. Run on every deploy, inside `db-migrate`

- Good: uses the task, image, role and DB user that already run on every deploy
- Good: runs before the service is updated
- Good: no extra ECS task, Terraform init or workflow job
- Bad: errors show up in the migration logs rather than in a separately named step

### 2. Run on every deploy, as a separate step in `database-migrations.yml`

Call `make release-run-setup-foreign-tables` after `make release-run-database-migrations`.

- Good: a separately named step in the GitHub Actions run
- Bad: a second Terraform init and ECS task launch on every deploy, adding a minute or two, for a few milliseconds of SQL
- Bad: a second copy of the same role and user plumbing to maintain

### 3. Run only when the foreign table models change

Use a path filter on `api/src/db/models/foreign/**`, `api/src/db/models/legacy_mixin/**` and `dialect.py`.

- Good: nothing runs when nothing changed
- Bad: deploys don't map to single commits. A production release contains weeks of commits, and each environment is deployed on its own schedule, so the check would have to compare each environment's deployed version with the new one.
- Bad: the database can change without a code change. Rebuilding the foreign server drops its tables (#13148 to #13150), and tables can be dropped by hand.
- Bad: saves almost nothing, since the statements are cheap

### 4. Manual `workflow_dispatch` workflow

- Good: no local AWS or Terraform setup needed
- Bad: someone still has to remember to run it in every environment, which is the problem this ticket is about
- Bad: does not apply changes to existing tables

## Out of Scope

Creating or repointing the `grants` foreign server and its user mappings stays manual. It needs Oracle credentials and network changes and happens rarely; see [legacy-transforms.md](../../../documentation/api/legacy-transforms.md).

## Follow-up Tickets

1. Run setup-foreign-tables as part of `db-migrate`
2. Recreate foreign tables whose definition changed
3. Log foreign tables that no longer have a model (optional)
