"""
One-off backfill for API Gateway keys that were imported disabled and without a usage plan.

From 2026-07-15 until the fix in #12422, the CSV sent to API Gateway's import_api_keys
wasn't quoted. The comma in the key description shifted the columns, so every key created
from the dashboard was imported disabled and not attached to any usage plan, even though
its user_api_key row is active.

The gateway key's description starts with "API key for api_key_id=<uuid>", which ties it to
a user_api_key row in a specific environment. This task enables each such key whose row is
active and attaches it to this environment's public usage plan. It only needs the gateway
key ID, not the raw key value.

API keys are account-wide, and several environments share an account, so keys belonging to
other environments are listed too. They have no matching row here and are skipped.

Runs as a dry run unless --apply is passed.

The API's own role can't list or change gateway keys, so run this with the dedicated
api-key-backfill role (see infra/modules/service/api_key_backfill_role.tf):

    bin/terraform-init infra/api/service <env>
    role_arn=$(terraform -chdir=infra/api/service output -raw api_key_backfill_role_arn)
    bin/run-command --task-role-arn "$role_arn" api <env> \\
        '["flask", "task", "backfill-api-gateway-keys"]'
"""

import logging
import re
import uuid
from enum import StrEnum

import botocore.client
import click
from botocore.config import Config
from botocore.exceptions import ClientError
from sqlalchemy import Row, select

import src.adapters.db as db
from src.adapters.aws import get_boto_session
from src.adapters.aws.api_gateway_adapter import (
    ApiGatewayConfig,
    ApiGatewayKey,
    add_api_key_to_usage_plan,
    enable_api_key,
    list_api_keys,
    list_usage_plan_key_ids,
)
from src.adapters.db import flask_db
from src.constants.lookup_constants import JobType
from src.db.models.user_models import UserApiKey
from src.task.ecs_background_task import ecs_background_task
from src.task.task import Task
from src.task.task_blueprint import task_blueprint

logger = logging.getLogger(__name__)

API_KEY_ID_PATTERN = re.compile(r"api_key_id=([0-9a-fA-F-]{36})")
USER_ID_PATTERN = re.compile(r"user_id=([0-9a-fA-F-]{36})")

# API Gateway's control plane is rate limited per account, and the account is shared by
# several environments, so retry throttled calls with backoff.
API_GATEWAY_CLIENT_CONFIG = Config(retries={"mode": "adaptive", "max_attempts": 10})


class BackfillAction(StrEnum):
    FIX = "fix"
    ALREADY_OK = "already_ok"
    SKIP_NO_MATCHING_ROW = "skip_no_matching_row"
    SKIP_INACTIVE_ROW = "skip_inactive_row"
    SKIP_USER_MISMATCH = "skip_user_mismatch"


class BackfillApiGatewayKeysError(Exception):
    """Raised when one or more keys couldn't be fixed."""

    pass


def parse_uuid(pattern: re.Pattern, description: str | None) -> uuid.UUID | None:
    if not description:
        return None

    match = pattern.search(description)
    if match is None:
        return None

    try:
        return uuid.UUID(match.group(1))
    except ValueError:
        return None


class BackfillApiGatewayKeysTask(Task):

    class Metrics(StrEnum):
        GATEWAY_KEYS_TOTAL = "gateway_keys_total"
        GATEWAY_KEYS_WITHOUT_API_KEY_ID = "gateway_keys_without_api_key_id"
        ALREADY_OK = "already_ok"
        SKIPPED_NO_MATCHING_ROW = "skipped_no_matching_row"
        SKIPPED_INACTIVE_ROW = "skipped_inactive_row"
        SKIPPED_USER_MISMATCH = "skipped_user_mismatch"
        KEYS_TO_FIX = "keys_to_fix"
        KEYS_TO_ENABLE = "keys_to_enable"
        KEYS_TO_ATTACH = "keys_to_attach"
        KEYS_ENABLED = "keys_enabled"
        KEYS_ATTACHED = "keys_attached"
        KEYS_FAILED = "keys_failed"

    def __init__(
        self,
        db_session: db.Session,
        apply: bool = False,
        usage_plan_id: str | None = None,
        api_gateway_client: botocore.client.BaseClient | None = None,
    ) -> None:
        super().__init__(db_session)
        self.apply = apply
        self.usage_plan_id = usage_plan_id or ApiGatewayConfig().default_usage_plan_id
        self.api_gateway_client = api_gateway_client or get_boto_session().client(
            "apigateway", config=API_GATEWAY_CLIENT_CONFIG
        )

    def run_task(self) -> None:
        self.set_metrics({"dry_run": not self.apply, "usage_plan_id": self.usage_plan_id})
        logger.info(
            "Starting API Gateway key backfill",
            extra={"dry_run": not self.apply, "usage_plan_id": self.usage_plan_id},
        )

        usage_plan_key_ids = list_usage_plan_key_ids(self.api_gateway_client, self.usage_plan_id)
        gateway_keys = list_api_keys(self.api_gateway_client)
        self.set_metrics({self.Metrics.GATEWAY_KEYS_TOTAL: len(gateway_keys)})

        with self.db_session.begin():
            db_keys = {
                row.api_key_id: row
                for row in self.db_session.execute(
                    select(UserApiKey.api_key_id, UserApiKey.user_id, UserApiKey.is_active)
                )
            }

        for gateway_key in gateway_keys:
            self.process_gateway_key(gateway_key, usage_plan_key_ids, db_keys)

        if self.metrics[self.Metrics.KEYS_FAILED] > 0:
            raise BackfillApiGatewayKeysError(
                f"Failed to fix {self.metrics[self.Metrics.KEYS_FAILED]} API Gateway key(s)"
            )

    def process_gateway_key(
        self,
        gateway_key: ApiGatewayKey,
        usage_plan_key_ids: set[str],
        db_keys: dict[uuid.UUID, Row],
    ) -> None:
        api_key_id = parse_uuid(API_KEY_ID_PATTERN, gateway_key.description)
        if api_key_id is None:
            # Keys created before api_key_id was added to the description, the
            # frontend's internal key, and anything else not made by the dashboard.
            self.increment(self.Metrics.GATEWAY_KEYS_WITHOUT_API_KEY_ID)
            return

        in_usage_plan = gateway_key.id in usage_plan_key_ids
        action = self.classify(gateway_key, api_key_id, in_usage_plan, db_keys.get(api_key_id))

        log_extra = {
            "gateway_key_id": gateway_key.id,
            "api_key_id": api_key_id,
            "gateway_key_enabled": gateway_key.enabled,
            "in_usage_plan": in_usage_plan,
            "backfill_action": action,
            "dry_run": not self.apply,
        }

        if action != BackfillAction.FIX:
            logger.info("API Gateway key not changed", extra=log_extra)
            return

        self.increment(self.Metrics.KEYS_TO_FIX)
        if not gateway_key.enabled:
            self.increment(self.Metrics.KEYS_TO_ENABLE)
        if not in_usage_plan:
            self.increment(self.Metrics.KEYS_TO_ATTACH)

        if not self.apply:
            logger.info("Would fix API Gateway key", extra=log_extra)
            return

        try:
            if not gateway_key.enabled:
                enable_api_key(self.api_gateway_client, gateway_key.id)
                self.increment(self.Metrics.KEYS_ENABLED)

            if not in_usage_plan:
                add_api_key_to_usage_plan(
                    self.api_gateway_client, gateway_key.id, self.usage_plan_id
                )
                self.increment(self.Metrics.KEYS_ATTACHED)
        except ClientError:
            self.increment(self.Metrics.KEYS_FAILED)
            logger.exception("Failed to fix API Gateway key", extra=log_extra)
            return

        logger.info("Fixed API Gateway key", extra=log_extra)

    def classify(
        self,
        gateway_key: ApiGatewayKey,
        api_key_id: uuid.UUID,
        in_usage_plan: bool,
        db_key: Row | None,
    ) -> BackfillAction:
        if db_key is None:
            # The key belongs to another environment, the user deleted it from
            # the dashboard, or its import failed and the row was rolled back.
            self.increment(self.Metrics.SKIPPED_NO_MATCHING_ROW)
            return BackfillAction.SKIP_NO_MATCHING_ROW

        # The broken imports cut the description off before user_id, but when
        # it's there it has to agree with the row.
        user_id = parse_uuid(USER_ID_PATTERN, gateway_key.description)
        if user_id is not None and user_id != db_key.user_id:
            self.increment(self.Metrics.SKIPPED_USER_MISMATCH)
            return BackfillAction.SKIP_USER_MISMATCH

        if not db_key.is_active:
            self.increment(self.Metrics.SKIPPED_INACTIVE_ROW)
            return BackfillAction.SKIP_INACTIVE_ROW

        if gateway_key.enabled and in_usage_plan:
            self.increment(self.Metrics.ALREADY_OK)
            return BackfillAction.ALREADY_OK

        return BackfillAction.FIX


@task_blueprint.cli.command(
    "backfill-api-gateway-keys",
    help="Enable dashboard API keys that were imported to API Gateway disabled and attach them "
    "to this environment's public usage plan. Dry run unless --apply is passed.",
)
@click.option(
    "--apply",
    is_flag=True,
    default=False,
    help="Make the changes. Without this flag, only report what would change.",
)
@click.option(
    "--usage-plan-id",
    default=None,
    help="Usage plan to attach keys to. Defaults to API_GATEWAY_DEFAULT_USAGE_PLAN_ID.",
)
@flask_db.with_db_session()
@ecs_background_task(task_name=JobType.BACKFILL_API_GATEWAY_KEYS)
def backfill_api_gateway_keys(
    db_session: db.Session, apply: bool, usage_plan_id: str | None
) -> None:
    BackfillApiGatewayKeysTask(db_session, apply=apply, usage_plan_id=usage_plan_id).run()
