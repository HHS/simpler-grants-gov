##################################################
# Constants
##################################################

APP_NAME := grants-api

# Colors for output, can be used as:
# 	echo -e "this text is the default color $(RED) this text is red $(NO_COLOR) everything here is the default color again"
RED := \033[0;31m
NO_COLOR := \033[0m

# Required for CI flags below to work properly
SHELL = /bin/bash -o pipefail

# The APP_DIR variable is the path from the root of the repository to this Makefile.
# This variable is used to display errors from MyPy in the 'Files Changed'
# section of a pull request. If this is set to the incorrect value, you won't be able
# to see the errors on the correct files in that section
APP_DIR := api
ifdef CI
 DOCKER_EXEC_ARGS := -T -e CI -e PYTEST_ADDOPTS="--color=yes"
 MYPY_FLAGS := --no-pretty
 # The perl command here modifies the output format to appear as a warning on the github action
 # See https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands#setting-a-warning-message
 MYPY_POSTPROC := | perl -pe "s/^(.+):(\d+):(\d+): error: (.*)/::warning file=$(APP_DIR)\/\1,line=\2,col=\3::\1:\2:\3 :error: \4/ or s/^/::warning ::/"
endif

# By default, all python/uv commands will run inside of the docker container
# if you wish to run this natively, add PY_RUN_APPROACH=local to your environment vars
# You can set this by either running `export PY_RUN_APPROACH=local` in your shell or add
# it to your ~/.zshrc file (and run `source ~/.zshrc`)
ifeq "$(PY_RUN_APPROACH)" "local"
PY_RUN_CMD := uv run
else
PY_RUN_CMD := docker compose run $(DOCKER_EXEC_ARGS) --rm $(APP_NAME)
endif

FLASK_CMD := $(PY_RUN_CMD) flask

# Docker user configuration
# This logic is to avoid issues with permissions and mounting local volumes,
# which should be owned by the same UID for Linux distros. Mac OS can use root,
# but it is best practice to run things as with least permission where possible

# Can be set by adding user=<username> and/ or uid=<id> after the make command
# If variables are not set explicitly: try looking up values from current
# environment, otherwise fixed defaults.
# uid= defaults to 0 if user= set (which makes sense if user=root, otherwise you
# probably want to set uid as well).
ifeq ($(user),)
RUN_USER ?= $(or $(strip $(USER)),nodummy)
RUN_UID ?= $(or $(strip $(shell id -u)),4000)
else
RUN_USER = $(user)
RUN_UID = $(or $(strip $(uid)),0)
endif

export RUN_USER
export RUN_UID

release-build:
	docker buildx build \
		--target release \
		--platform=linux/amd64 \
		--build-arg RUN_USER=$(RUN_USER) \
		--build-arg RUN_UID=$(RUN_UID) \
		$(OPTS) \
		.

##################################################
# Local Development Environment Setup
##################################################

setup-local:
	# Install dependencies
	uv sync --all-groups --locked

setup-env-override-file:
	./bin/setup-env-override-file.sh $(args)

##################################################
# API Build & Run
##################################################

build:
	docker compose build

start: ## Start the API for CI/CD or local Dev work where we don't need OpenSearch Dashboard
	docker compose up grants-api --detach

start-full: ## Start the API including OpenSearch Dashboard
	docker compose up --detach

start-debug:
	docker compose -f docker-compose.yml -f docker-compose.debug.yml up --detach

run-logs: start ## Start the API and follow the logs
	docker compose logs --follow --no-color $(APP_NAME)

init-components: init-db init-opensearch init-s3mock init-sqsmock init-dynamodb init-mock-soap-services init-mailpit

init: setup-env-override-file build init-components ## Run all of the init tasks (including build) to set up DB, Search, s3/sqs mocks, and Mock services. To do this "from scratch" use remake-backend instead

init-ci-cd: setup-env-override-file init-components ## Do not build, but do run all of the init tasks to set up DB, Search, s3/sqs mocks, and Mock services. To do this "from scratch" use remake-backend instead

clean-volumes: ## Remove project docker volumes - which includes the DB, and OpenSearch state
	docker compose down --volumes
	docker compose -f ../backend/docker-compose.db.yml down --volumes

volume-recreate: clean-volumes init ## Destroy current volumes, setup new ones - will remove all existing data

stop: ## Stop the docker containers
	docker compose down
	docker compose -f ../backend/docker-compose.db.yml down

check: format-check lint db-check-migrations test

remake-backend: volume-recreate setup-api-data ## Completely recreate API services, load data into the DB and search index

##################################################
# DB & migrations
##################################################

#########################
# DB running / setup
#########################

# Docker starts the image for the DB but it's not quite
# ready to accept connections so we add a brief wait script
init-db: start-db setup-postgres-db db-migrate

start-db:
	docker compose -f ../backend/docker-compose.db.yml up --detach grants-db
	../backend/scripts/wait-for-local-db.sh

#########################
# DB Migrations
#########################

alembic_config := ./src/db/migrations/alembic.ini
alembic_cmd := $(PY_RUN_CMD) alembic --config $(alembic_config)

db-migrate: ## Apply pending migrations to db
	$(PY_RUN_CMD) db-migrate

db-migrate-down: ## Rollback last migration in db
	$(PY_RUN_CMD) db-migrate-down

db-migrate-down-all: ## Rollback all migrations
	$(PY_RUN_CMD) db-migrate-down-all

check-migrate-msg:
ifndef MIGRATE_MSG
	$(error MIGRATE_MSG is undefined)
endif

db-migrate-create: check-migrate-msg ## Create database migration with description MIGRATE_MSG
	$(alembic_cmd) revision --autogenerate -m "$(MIGRATE_MSG)"

MIGRATE_MERGE_MSG := Merge multiple heads
db-migrate-merge-heads: ## Create a new migration that depends on all existing `head`s
	$(alembic_cmd) merge heads -m "$(MIGRATE_MERGE_MSG)" $(args)

db-migrate-current: ## Show current revision for a database
	$(alembic_cmd) current $(args)

db-migrate-history: ## Show migration history
	$(alembic_cmd) history $(args)

db-migrate-heads: ## Show migrations marked as a head
	$(alembic_cmd) heads $(args)

db-seed-local: ## Generate records into your local database
	$(PY_RUN_CMD) db-seed-local $(args)

db-seed-local-with-agencies: ## add an opportunity for each agency
	$(PY_RUN_CMD) db-seed-local --cover_all_agencies=true

db-check-migrations: ## Verify the DB schema matches the DB migrations generated
	$(alembic_cmd) check || (echo -e "\n$(RED)Migrations are not up-to-date, make sure you generate migrations by running 'make db-migrate-create <msg>'$(NO_COLOR)"; exit 1)

create-erds: # Create ERD diagrams for our DB schema
	docker compose run --rm openapi-tools create-erds
	mv bin/*.png ../documentation/api/database/erds

setup-postgres-db: ## Does any initial setup necessary for our local database to work
	$(PY_RUN_CMD) setup-postgres-db

##################################################
# Opensearch
##################################################

init-opensearch: start-opensearch ## Start the opensearch service locally

start-opensearch:
	docker compose up --detach opensearch-node
	./bin/wait-for-local-opensearch.sh

init-opensearch-dashboards: start-opensearch-dashboards

start-opensearch-dashboards:
	docker compose up --detach opensearch-dashboards

##################################################
# S3 Mock
##################################################

init-s3mock: start-s3mock

start-s3mock:
	docker compose up --detach s3mock


##################################################
# SQS Mock
##################################################

init-sqsmock: start-sqsmock

start-sqsmock:
	docker compose up --detach sqsmock


##################################################
# DynamoDB Local
##################################################

init-dynamodb: start-dynamodb setup-dynamodb

start-dynamodb:
	docker compose up --detach dynamodb-local
	./bin/wait-for-local-dynamodb.sh

setup-dynamodb: ## Create local DynamoDB tables
	$(PY_RUN_CMD) setup-local-dynamodb


##################################################
# Form Schema
# Example usage:
# make dat-to-jsonschema args="tests/src/form_schema/SF424_Individual_2_0-V2.0_F668.xls"
##################################################

dat-to-jsonschema:
	$(PY_RUN_CMD) dat-to-jsonschema $(args)

##################################################
# Mock Oauth Server
##################################################

init-mock-oauth2: start-mock-oauth2

start-mock-oauth2:
	docker compose up --detach mock-oauth2-server

##################################################
# Mailpit (local email capture)
##################################################

init-mailpit: start-mailpit

start-mailpit:
	docker compose up --detach mailpit

preview-new-opportunity-email: start-mailpit ## Send the new opportunity email to Mailpit, read it at http://localhost:8025
	$(PY_RUN_CMD) python3 -m tool.preview_emails.preview_new_opportunity_email

##################################################
# Testing
##################################################

test: ## Run all tests except the audit logging ones, which need their own process
	$(PY_RUN_CMD) pytest -m "not audit" $(args)

test-audit: ## Run the audit logging tests, which install a process-wide audit hook
	$(PY_RUN_CMD) pytest -m "audit" $(args)


test-coverage: ## Run tests and generate coverage report
	$(PY_RUN_CMD) coverage run --branch --source=src -m pytest -m "not audit" $(args)
	$(PY_RUN_CMD) coverage run --data-file=.coverage.audit --branch --source=src -m pytest -m "audit" $(args)
	$(PY_RUN_CMD) coverage combine --data-file=.coverage --append
	$(PY_RUN_CMD) coverage report

test-coverage-report: ## Open HTML test coverage report
	$(PY_RUN_CMD) coverage html --directory .coverage_report
	open .coverage_report/index.html

##################################################
# Formatting and linting
##################################################

format: ## Format files
	$(PY_RUN_CMD) isort --atomic src tests bin
	$(PY_RUN_CMD) black src tests bin

format-check: ## Check file formatting
	$(PY_RUN_CMD) isort --atomic --check-only src tests bin
	$(PY_RUN_CMD) black --check src tests bin

lint: lint-py ## Lint

lint-py: lint-ruff lint-mypy

lint-ruff:
	$(PY_RUN_CMD) ruff check .

lint-ruff-fix:
	$(PY_RUN_CMD) ruff check . --fix

lint-mypy:
	$(PY_RUN_CMD) mypy --show-error-codes $(MYPY_FLAGS) src bin $(MYPY_POSTPROC)

lint-security: # https://bandit.readthedocs.io/en/latest/index.html
	$(PY_RUN_CMD) bandit -c pyproject.toml -r . --number 3 --skip B101 -ll -x ./.venv


##################################################
# CLI Commands
##################################################

cmd: ## Run Flask app CLI command (Run `make cli args="--help"` to see list of CLI commands)
	$(FLASK_CMD) $(args)

openapi-spec: ## Generate OpenAPI spec
	docker compose run --rm -e DB_CHECK_CONNECTION_ON_INIT=false openapi-tools flask --app src.app spec --format yaml --output openapi.generated.yml

openapi-spec-common-grants:
	$(FLASK_CMD) common_grants spec --output ./openapi-cg.generated.yml

check-spec: openapi-spec-common-grants
	cg check spec ./openapi-cg.generated.yml


copy-oracle-data:
	$(FLASK_CMD) data-migration copy-oracle-data

setup-foreign-tables:
	$(FLASK_CMD) data-migration setup-foreign-tables

seed-local-legacy-tables:
	$(PY_RUN_CMD) python3 -m tests.lib.seed_local_legacy_tables

generate-internal-token:
	$(FLASK_CMD) task generate-internal-token $(args)

seed-local-soap-certificate:
	$(PY_RUN_CMD) seed-local-soap-certificate --dir-path "$(DIR_PATH)" --agency-code "${AGENCY_CODE}"


##################################################
# Tasks/Jobs
##################################################

populate-search-opportunities: ## Load opportunities from the DB into the search index, run "make db-seed-local" first to populate your database
	$(FLASK_CMD) load-search-data load-opportunity-data $(args)

populate-search-agencies: ## Load agencies from the DB into the search index, run "make db-seed-local" first to populate your database
	$(FLASK_CMD) load-search-data load-agency-data $(args)

run-submission-consumer: ## Run the application submission consumer
	$(FLASK_CMD) submission-consumer run

# This doesn't use our usual pre-defined prefix command since this only works
# when run with docker as we use it to run the code async. Outside docker that
# isn't something we have a simple way to support that.
run-submission-consumer-async: ## Run the application submission consumer without blocking
	docker compose run --detach --rm grants-api flask submission-consumer run

run-local-file-scanner-async: ## Run the mock file scanner as its own process without blocking
	docker compose run --detach --rm --name grants-file-scanner grants-api flask local-file-scanner run

run-email-notifications: ## Send email notifications
	$(FLASK_CMD) task email-notifications $(args)

run-new-opportunity-notification: ## Queue the daily new opportunity email for opted-in users
	$(FLASK_CMD) task new-opportunity-notification $(args)

run-saved-search-notification: ## Queue saved search emails for users whose saved searches have new matches
	$(FLASK_CMD) task saved-search-notification $(args)

seed-new-opportunity-notification: ## Subscribe local users and create opportunities for the next new opportunity email
	$(PY_RUN_CMD) python3 -m tests.lib.seed_new_opportunity_notification $(args)

# The processor runs until stopped unless batches is set, then it exits after that many batches.
# Send the emails queued in notification_queue, pass batches=N to stop after N batches.
start-notification-processor:
	$(PY_RUN_CMD) $(if $(batches),env NOTIFICATION_PROCESSOR_MAXIMUM_BATCH_COUNT=$(batches)) flask task process-notification-queue $(args)

setup-api-data: db-seed-local populate-search-opportunities populate-search-agencies  ## Load all the data, especially useful for inital setup

##################################################
# Miscellaneous Utilities
##################################################

login: start ## Start shell in running container
	docker exec -it $(APP_NAME) bash

DB_URI := postgresql://$(DB_USER)@$(DB_HOST):$(DB_PORT)/$(DB_NAME)?options=-csearch_path%3dapi,legacy,staging
login-db: ## Start psql with project environment variables
	PGPASSWORD=$$DB_PASSWORD psql $(DB_URI)

console: ## Start interactive Python console
	$(PY_RUN_CMD) python3 -i -m tool.console.interactive

help: ## Prints the help documentation and info about each command
	@grep -E '^[/a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-30s\033[0m %s\n", $$1, $$2}'

##################################################
# XML Validation Tests
##################################################

fetch-xsds: ## Pre-fetch and cache XSD files for offline validation (usage: make fetch-xsds xsd_dir=../services/xml_generation/xsds/)
	$(PY_RUN_CMD) flask task fetch-xsds $(if $(cache_dir),--xsd-dir $(xsd_dir)) $(if $(form),--form $(form)) $(args)

check-xsd-drift: ## Check for drift between committed XSDs and live grants.gov copies
	$(PY_RUN_CMD) flask task check-xsd-drift $(args)

##################################################
# Load testing
##################################################

load-test-local: # Load test the local environment at localhost:3000
	artillery run artillery-load-test.yml

load-test-dev: # Load test the dev environment in aws. Requires API_KEY env var set to a valid API key.
	env API_KEY=$(API_KEY) artillery run -e dev artillery-load-test.yml

load-test-staging: # Load test the staging environment in aws. Requires API_KEY env var set to a valid API key.
	env API_KEY=$(API_KEY) artillery run -e staging artillery-load-test.yml

load-test-prod: # Load test the production environment in aws. Please test responsibly. Requires API_KEY env var set to a valid API key.
	env API_KEY=$(API_KEY) artillery run -e prod artillery-load-test.yml



#########################
# Mock SOAP services
#########################
init-mock-soap-services: start-mock-soap-services ## Initialize the applicants soap api

start-mock-soap-services: ## start applicants soap api
	docker compose up --detach mock-applicants-soap-api

validate-simpler-endpoints:
	$(PY_RUN_CMD) validate-simpler-endpoints

####################
# XML Generation CLI
####################

generate-xml: ## Generate XML from JSON (usage: make generate-xml json='{"field": "value"}' form=SF424_4_0 [attachments='{"uuid": {...}}'])
	$(PY_RUN_CMD) flask task generate-xml --json '$(json)' --form $(or $(form),SF424_4_0) $(if $(attachments),--attachments '$(attachments)')
