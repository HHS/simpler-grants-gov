import uuid
from collections.abc import Callable
from unittest.mock import Mock

import pytest
from botocore.exceptions import ClientError

import src.task.api_keys.backfill_api_gateway_keys_task as backfill_module
from src.task.api_keys.backfill_api_gateway_keys_task import (
    BackfillApiGatewayKeysError,
    BackfillApiGatewayKeysTask,
)
from tests.src.db.models.factories import UserApiKeyFactory

Metrics = BackfillApiGatewayKeysTask.Metrics


class FakePaginator:
    def __init__(self, list_items: Callable[..., list[dict]]):
        self.list_items = list_items

    def paginate(self, **kwargs) -> list[dict]:
        # Split into pages of two so the task has to follow pagination
        items = self.list_items(**kwargs)
        return [{"items": items[i : i + 2]} for i in range(0, len(items), 2)]


class FakeApiGatewayClient:
    """In-memory stand-in for the parts of the API Gateway client the task uses."""

    def __init__(self):
        self.api_keys: dict[str, dict] = {}
        self.usage_plans: dict[str, set[str]] = {}

    def create_usage_plan(self, name: str) -> dict:
        usage_plan_id = f"plan-{len(self.usage_plans)}"
        self.usage_plans[usage_plan_id] = set()
        return {"id": usage_plan_id, "name": name}

    def create_api_key(self, name: str, enabled: bool, description: str | None = None) -> dict:
        key = {"id": f"key-{len(self.api_keys)}", "name": name, "enabled": enabled}
        if description is not None:
            key["description"] = description
        self.api_keys[key["id"]] = key
        return key

    def get_api_key(self, apiKey: str, includeValue: bool = False) -> dict:
        return dict(self.api_keys[apiKey])

    def get_usage_plan(self, usagePlanId: str) -> dict:
        if usagePlanId not in self.usage_plans:
            raise ClientError({"Error": {"Code": "NotFoundException"}}, "GetUsagePlan")
        return {"id": usagePlanId}

    def get_paginator(self, operation_name: str) -> FakePaginator:
        if operation_name == "get_api_keys":
            return FakePaginator(lambda includeValues: [dict(k) for k in self.api_keys.values()])
        if operation_name == "get_usage_plan_keys":
            return FakePaginator(
                lambda usagePlanId: [{"id": key_id} for key_id in self.usage_plans[usagePlanId]]
            )
        raise NotImplementedError(operation_name)

    def update_api_key(self, apiKey: str, patchOperations: list[dict]) -> dict:
        for operation in patchOperations:
            assert operation == {"op": "replace", "path": "/enabled", "value": "true"}
            self.api_keys[apiKey]["enabled"] = True
        return dict(self.api_keys[apiKey])

    def create_usage_plan_key(self, usagePlanId: str, keyId: str, keyType: str) -> dict:
        assert keyType == "API_KEY"
        if keyId in self.usage_plans[usagePlanId]:
            raise ClientError({"Error": {"Code": "ConflictException"}}, "CreateUsagePlanKey")
        self.usage_plans[usagePlanId].add(keyId)
        return {"id": keyId}


@pytest.fixture
def api_gateway_client(monkeypatch):
    client = FakeApiGatewayClient()
    session = Mock()
    session.client.return_value = client
    monkeypatch.setattr(backfill_module, "get_boto_session", lambda: session)
    return client


@pytest.fixture
def usage_plan_id(api_gateway_client, monkeypatch):
    usage_plan_id = api_gateway_client.create_usage_plan(name="api-test-public-usage-plan")["id"]
    monkeypatch.setenv("API_GATEWAY_DEFAULT_USAGE_PLAN_ID", usage_plan_id)
    return usage_plan_id


def create_gateway_key(
    api_gateway_client,
    description: str | None,
    enabled: bool = False,
    usage_plan_id: str | None = None,
) -> str:
    key_id = api_gateway_client.create_api_key(
        name="test key", enabled=enabled, description=description
    )["id"]

    if usage_plan_id:
        api_gateway_client.create_usage_plan_key(
            usagePlanId=usage_plan_id, keyId=key_id, keyType="API_KEY"
        )

    return key_id


def broken_description(api_key) -> str:
    """The description the unquoted CSV import left behind, cut off at the comma."""
    return f"API key for api_key_id={api_key.api_key_id}"


def full_description(api_key) -> str:
    return f"API key for api_key_id={api_key.api_key_id}, user_id={api_key.user_id}"


def get_key_state(api_gateway_client, usage_plan_id, key_id) -> tuple[bool, bool]:
    enabled = api_gateway_client.get_api_key(apiKey=key_id)["enabled"]
    return enabled, key_id in api_gateway_client.usage_plans[usage_plan_id]


def run_task(db_session, api_gateway_client, apply: bool) -> BackfillApiGatewayKeysTask:
    task = BackfillApiGatewayKeysTask(
        db_session, apply=apply, api_gateway_client=api_gateway_client
    )
    task.run()
    return task


@pytest.fixture
def gateway_keys(enable_factory_create, api_gateway_client, usage_plan_id):
    """One gateway key for each case the task handles."""
    broken = UserApiKeyFactory.create(is_active=True)
    disabled_in_plan = UserApiKeyFactory.create(is_active=True)
    enabled_no_plan = UserApiKeyFactory.create(is_active=True)
    already_ok = UserApiKeyFactory.create(is_active=True)
    inactive = UserApiKeyFactory.create(is_active=False)
    user_mismatch = UserApiKeyFactory.create(is_active=True)

    return {
        "broken": create_gateway_key(api_gateway_client, broken_description(broken)),
        "disabled_in_plan": create_gateway_key(
            api_gateway_client, full_description(disabled_in_plan), usage_plan_id=usage_plan_id
        ),
        "enabled_no_plan": create_gateway_key(
            api_gateway_client, full_description(enabled_no_plan), enabled=True
        ),
        "already_ok": create_gateway_key(
            api_gateway_client,
            full_description(already_ok),
            enabled=True,
            usage_plan_id=usage_plan_id,
        ),
        "inactive": create_gateway_key(api_gateway_client, broken_description(inactive)),
        "no_matching_row": create_gateway_key(
            api_gateway_client, f"API key for api_key_id={uuid.uuid4()}"
        ),
        "user_mismatch": create_gateway_key(
            api_gateway_client,
            f"API key for api_key_id={user_mismatch.api_key_id}, user_id={uuid.uuid4()}",
        ),
        "no_api_key_id": create_gateway_key(api_gateway_client, "Frontend internal key"),
        "no_description": create_gateway_key(api_gateway_client, None),
    }


def test_dry_run_reports_without_changing_keys(
    db_session, api_gateway_client, usage_plan_id, gateway_keys
):
    before = {
        name: get_key_state(api_gateway_client, usage_plan_id, key_id)
        for name, key_id in gateway_keys.items()
    }

    task = run_task(db_session, api_gateway_client, apply=False)

    after = {
        name: get_key_state(api_gateway_client, usage_plan_id, key_id)
        for name, key_id in gateway_keys.items()
    }
    assert after == before
    assert task.metrics[Metrics.GATEWAY_KEYS_TOTAL] == 9
    assert task.metrics[Metrics.GATEWAY_KEYS_WITHOUT_API_KEY_ID] == 2
    assert task.metrics[Metrics.KEYS_TO_FIX] == 3
    assert task.metrics[Metrics.KEYS_TO_ENABLE] == 2
    assert task.metrics[Metrics.KEYS_TO_ATTACH] == 2
    assert task.metrics[Metrics.ALREADY_OK] == 1
    assert task.metrics[Metrics.SKIPPED_INACTIVE_ROW] == 1
    assert task.metrics[Metrics.SKIPPED_NO_MATCHING_ROW] == 1
    assert task.metrics[Metrics.SKIPPED_USER_MISMATCH] == 1
    assert task.metrics[Metrics.KEYS_ENABLED] == 0
    assert task.metrics[Metrics.KEYS_ATTACHED] == 0
    assert task.metrics["dry_run"] is True


def test_apply_fixes_only_keys_with_an_active_row(
    db_session, api_gateway_client, usage_plan_id, gateway_keys
):
    task = run_task(db_session, api_gateway_client, apply=True)

    expected = {
        "broken": (True, True),
        "disabled_in_plan": (True, True),
        "enabled_no_plan": (True, True),
        "already_ok": (True, True),
        "inactive": (False, False),
        "no_matching_row": (False, False),
        "user_mismatch": (False, False),
        "no_api_key_id": (False, False),
        "no_description": (False, False),
    }
    for name, key_id in gateway_keys.items():
        assert get_key_state(api_gateway_client, usage_plan_id, key_id) == expected[name], name

    assert task.metrics[Metrics.KEYS_TO_FIX] == 3
    assert task.metrics[Metrics.KEYS_ENABLED] == 2
    assert task.metrics[Metrics.KEYS_ATTACHED] == 2
    assert task.metrics[Metrics.KEYS_FAILED] == 0
    assert task.metrics["dry_run"] is False


def test_apply_is_idempotent(db_session, api_gateway_client, usage_plan_id, gateway_keys):
    run_task(db_session, api_gateway_client, apply=True)
    task = run_task(db_session, api_gateway_client, apply=False)

    assert task.metrics[Metrics.KEYS_TO_FIX] == 0
    assert task.metrics[Metrics.ALREADY_OK] == 4


def test_failed_key_does_not_stop_the_others(
    db_session, api_gateway_client, usage_plan_id, enable_factory_create, monkeypatch
):
    failing_key = create_gateway_key(
        api_gateway_client, broken_description(UserApiKeyFactory.create(is_active=True))
    )
    working_key = create_gateway_key(
        api_gateway_client, broken_description(UserApiKeyFactory.create(is_active=True))
    )

    real_add = backfill_module.add_api_key_to_usage_plan

    def add_or_fail(client, api_key_id, plan_id):
        if api_key_id == failing_key:
            raise ClientError({"Error": {"Code": "ConflictException"}}, "CreateUsagePlanKey")
        real_add(client, api_key_id, plan_id)

    monkeypatch.setattr(backfill_module, "add_api_key_to_usage_plan", add_or_fail)

    task = BackfillApiGatewayKeysTask(db_session, apply=True, api_gateway_client=api_gateway_client)
    with pytest.raises(BackfillApiGatewayKeysError):
        task.run()

    assert get_key_state(api_gateway_client, usage_plan_id, working_key) == (True, True)
    assert task.metrics[Metrics.KEYS_FAILED] == 1


def test_missing_usage_plan_fails_before_changing_keys(
    db_session, api_gateway_client, enable_factory_create
):
    key_id = create_gateway_key(
        api_gateway_client, broken_description(UserApiKeyFactory.create(is_active=True))
    )

    task = BackfillApiGatewayKeysTask(
        db_session, apply=True, usage_plan_id="missing", api_gateway_client=api_gateway_client
    )
    with pytest.raises(ClientError):
        task.run()

    assert api_gateway_client.get_api_key(apiKey=key_id)["enabled"] is False


def test_cli_dry_run_by_default(cli_runner, api_gateway_client, usage_plan_id, gateway_keys):
    result = cli_runner.invoke(args=["task", "backfill-api-gateway-keys"])

    assert result.exit_code == 0, result.output
    assert get_key_state(api_gateway_client, usage_plan_id, gateway_keys["broken"]) == (
        False,
        False,
    )


def test_cli_apply(cli_runner, api_gateway_client, usage_plan_id, gateway_keys):
    result = cli_runner.invoke(args=["task", "backfill-api-gateway-keys", "--apply"])

    assert result.exit_code == 0, result.output
    assert get_key_state(api_gateway_client, usage_plan_id, gateway_keys["broken"]) == (
        True,
        True,
    )
