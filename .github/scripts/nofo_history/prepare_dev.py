"""Run the fixed history preparation on the deployed NOFO dev task definition.

No environment, image, command or role override is accepted. AWS authentication
and Terraform installation are supplied by the manual GitHub Actions workflow.
"""

import json
import os
import re
import shlex
import signal
import subprocess
import sys
import time
from pathlib import Path

STARTED_BY = "nofo-history-dev"
MODULE = "infra/nofos/service"
ENVIRONMENT = "infra-dev"
LABEL = "dev"
SUCCESS = "Document audit index complete: 0 events missing."
RESULT_VALIDATOR = None
REQUIRE_ZERO_UNRESOLVED_OWNERSHIP = True
COMPLETION_MESSAGE = (
    "{label} backfill and completeness check passed. Constance is unchanged; you may "
    "now enable DOCUMENT_HISTORY_INDEX_ENABLED in {environment} and test history."
)
TIMEOUT = 30 * 60
VERIFICATION_FIELDS = {
    "first_page_ms",
    "second_page_ms",
    "first_page_rows",
    "second_page_rows",
    "duplicate_page_events",
    "legacy_read_ms",
    "legacy_visible_events",
    "indexed_visible_events",
    "legacy_only_events",
    "indexed_only_events",
    "legacy_only_deleted_objects",
    "postgresql_plan_checked",
    "named_index_seen",
}
COMMAND = [
    "sh",
    "-c",
    "cd /app/nofos && "
    "poetry run python manage.py shell -c "
    "'from constance import config; import sys; "
    'sys.exit("Keep DOCUMENT_HISTORY_INDEX_ENABLED disabled") '
    "if config.DOCUMENT_HISTORY_INDEX_ENABLED else None' && "
    "poetry run python manage.py backfill_document_audit_index --chunk-size 100 && "
    "poetry run python manage.py backfill_document_audit_index --check",
]


def aws(service, operation, **params):
    args = ["aws", "--no-cli-pager", service, operation, "--output", "json"]
    for key, value in params.items():
        if isinstance(value, bool):
            args.append("--" + ("" if value else "no-") + key.replace("_", "-"))
            continue
        args.append("--" + key.replace("_", "-"))
        args.append(
            json.dumps(value) if isinstance(value, (dict, list)) else str(value)
        )
    # Do not emit AWS responses or errors containing task-definition configuration.
    result = subprocess.run(args, capture_output=True, text=True, timeout=90)
    if result.returncode:
        raise RuntimeError(
            f"AWS {service} {operation} failed; check workflow role permissions."
        )
    return json.loads(result.stdout)


def output(name):
    return subprocess.check_output(
        ["terraform", f"-chdir={MODULE}", "output", "-raw", name],
        text=True,
        stderr=subprocess.PIPE,
    ).strip()


def require_stable_service(cluster, service_name, label="Dev"):
    response = aws("ecs", "describe-services", cluster=cluster, services=service_name)
    services = response.get("services", [])
    if response.get("failures") or len(services) != 1:
        raise RuntimeError(f"Cannot identify the {label.lower()} service.")
    service = services[0]
    if (
        service.get("status") != "ACTIVE"
        or service.get("desiredCount", 0) < 1
        or service.get("runningCount") != service["desiredCount"]
        or service.get("pendingCount") != 0
        or len(service.get("deployments", [])) != 1
        or service["deployments"][0].get("rolloutState") != "COMPLETED"
    ):
        raise RuntimeError(
            f"{label} rollout is not complete. Wait for deployment before retrying."
        )
    arns = aws("ecs", "list-tasks", cluster=cluster, service_name=service_name)[
        "taskArns"
    ]
    if len(arns) != service["desiredCount"]:
        raise RuntimeError(
            f"{label} workers are still changing. Retry after rollout completes."
        )
    workers = aws("ecs", "describe-tasks", cluster=cluster, tasks=arns)
    if workers.get("failures") or len(workers.get("tasks", [])) != len(arns):
        raise RuntimeError(f"Cannot verify all {label.lower()} workers.")
    if any(
        worker.get("lastStatus") != "RUNNING"
        or worker.get("taskDefinitionArn") != service["taskDefinition"]
        for worker in workers["tasks"]
    ):
        raise RuntimeError(
            f"Old {label.lower()} workers remain. Wait for rollout before retrying."
        )
    return service


def wait_for_task(cluster, task_arn, timeout_seconds=TIMEOUT):
    deadline = time.monotonic() + timeout_seconds
    while time.monotonic() < deadline:
        response = aws("ecs", "describe-tasks", cluster=cluster, tasks=task_arn)
        if response.get("failures") or len(response.get("tasks", [])) != 1:
            raise RuntimeError(
                "Cannot inspect preparation task; verify its status before retrying."
            )
        task = response["tasks"][0]
        if task.get("lastStatus") == "STOPPED":
            return task
        print(f"Preparation task: {task.get('lastStatus', 'unknown')}", flush=True)
        time.sleep(15)
    raise RuntimeError(
        f"Preparation exceeded {timeout_seconds // 60} minutes; requesting task stop."
    )


def require_no_preparation(
    cluster, task_definition, started_by=STARTED_BY, label="dev"
):
    if aws("ecs", "list-tasks", cluster=cluster, started_by=started_by)["taskArns"]:
        raise RuntimeError(
            f"A {label} history task is already active. Inspect it before retrying."
        )
    # A stop request changes desired status before the process has exited.
    family = task_definition.rsplit("/", 1)[-1].rsplit(":", 1)[0]
    stopping = aws(
        "ecs", "list-tasks", cluster=cluster, family=family, desired_status="STOPPED"
    )["taskArns"]
    for offset in range(0, len(stopping), 100):
        response = aws(
            "ecs",
            "describe-tasks",
            cluster=cluster,
            tasks=stopping[offset : offset + 100],
        )
        if response.get("failures"):
            raise RuntimeError(
                "Cannot verify earlier preparation tasks; inspect them before retrying."
            )
        if any(
            t.get("startedBy") == started_by and t.get("lastStatus") != "STOPPED"
            for t in response["tasks"]
        ):
            raise RuntimeError(
                "An earlier preparation task is still stopping. Wait before retrying."
            )


def read_counts(log_options, container_name, task_arn, diagnose=False, verify=False):
    stream = f"{log_options['awslogs-stream-prefix']}/{container_name}/{task_arn.rsplit('/', 1)[-1]}"
    params = {
        "log_group_name": log_options["awslogs-group"],
        "log_stream_name": stream,
        "start_from_head": True,
        "region": log_options.get(
            "awslogs-region", os.environ.get("AWS_REGION", "us-east-1")
        ),
    }
    complete = False
    ownership_resolved = not REQUIRE_ZERO_UNRESOLVED_OWNERSHIP
    diagnostic_received = False
    verification_received = False
    # Output only the application's known count messages, never arbitrary logs.
    while True:
        result = aws("logs", "get-log-events", **params)
        for event in result.get("events", []):
            message = event["message"].strip()
            if verify and message.startswith("NOFO_HISTORY_VERIFICATION "):
                data = json.loads(message.removeprefix("NOFO_HISTORY_VERIFICATION "))
                counts = data.get("counts")
                if (
                    set(data) == {"status", "counts"}
                    and data["status"]
                    in (
                        "measured",
                        "target_missing",
                        "query_timeout",
                        "verification_failed",
                    )
                    and isinstance(counts, dict)
                    and set(counts).issubset(VERIFICATION_FIELDS)
                    and all(type(v) is int and 0 <= v < 10**12 for v in counts.values())
                    and (
                        data["status"] != "measured"
                        or set(counts) == VERIFICATION_FIELDS
                    )
                ):
                    print(message, flush=True)
                    verification_received = data["status"] == "measured"
                continue
            if diagnose and message.startswith("NOFO_HISTORY_DIAGNOSTIC "):
                data = json.loads(message.removeprefix("NOFO_HISTORY_DIAGNOSTIC "))
                counts = data.get("counts")
                if (
                    set(data) == {"total_missing", "counts"}
                    and type(data["total_missing"]) is int
                    and data["total_missing"] >= 0
                    and isinstance(counts, dict)
                    and all(
                        re.fullmatch(
                            r"(?:nofos\.(?:nofo|section|subsection)|composer\.(?:contentguide|contentguideinstance|contentguidesection|contentguidesubsection)):(?:total|event_type_[123]|invalid_json|dict_snapshot|empty_or_invalid_list|list_snapshot|invalid_object_uuid|retained_object_ownership|live_object|uuid_field_(?:nofo|nofo_id|section|section_id|content_guide|content_guide_id|content_guide_instance|content_guide_instance_id)|retained_parent_ownership|live_parent|parent_audit_exists)",
                            key,
                        )
                        and type(value) is int
                        and value >= 0
                        for key, value in counts.items()
                    )
                ):
                    print(message, flush=True)
                    diagnostic_received = True
                continue
            if message == SUCCESS:
                complete = True
                print(message, flush=True)
            elif RESULT_VALIDATOR and RESULT_VALIDATOR(message):
                complete = True
                print(message, flush=True)
            elif re.fullmatch(
                r"Document audit index(?: since \d{4}-\d{2}-\d{2})?: "
                r"\d+ resolved, \d+ unresolved ownership\.",
                message,
            ):
                ownership_resolved = message.endswith(", 0 unresolved ownership.")
                print(message, flush=True)
            elif re.fullmatch(
                r"Document audit index incomplete(?: since \d{4}-\d{2}-\d{2})?: "
                r"\d+ events missing\. Keep indexed reads disabled\.",
                message.removeprefix("CommandError: "),
            ):
                print(message.removeprefix("CommandError: "), flush=True)
        token = result.get("nextForwardToken")
        if not token or token == params.get("next_token"):
            if verify:
                return verification_received
            return diagnostic_received if diagnose else complete and ownership_resolved
        params["next_token"] = token


def prepare():
    diagnose = sys.argv[1:] == ["--diagnose"]
    verify = sys.argv[1:] == ["--verify"]
    if (
        sys.argv[1:] not in ([], ["--diagnose"], ["--verify"])
        or os.environ.get("GITHUB_REF") != "refs/heads/main"
    ):
        raise RuntimeError(
            f"Run the fixed {LABEL} workflow from main; arguments are not accepted."
        )
    subprocess.run(["./bin/terraform-init", MODULE, ENVIRONMENT], check=True)
    cluster, service_name = output("service_cluster_name"), output("service_name")
    service = require_stable_service(cluster, service_name, label=LABEL.capitalize())
    require_no_preparation(
        cluster,
        service["taskDefinition"],
        started_by=STARTED_BY,
        label=LABEL,
    )
    # Pin the revision used by the service, not the latest task-definition family.
    definition = aws(
        "ecs", "describe-task-definition", task_definition=service["taskDefinition"]
    )["taskDefinition"]
    containers = [
        c for c in definition["containerDefinitions"] if c["name"] == service_name
    ]
    if len(containers) != 1:
        raise RuntimeError("Cannot identify the application container.")
    container = containers[0]
    logging = container.get("logConfiguration", {})
    options = logging.get("options", {})
    if logging.get("logDriver") != "awslogs" or not all(
        key in options for key in ("awslogs-group", "awslogs-stream-prefix")
    ):
        raise RuntimeError(
            "Application CloudWatch logs are required to verify preparation output."
        )
    result = aws(
        "ecs",
        "run-task",
        cluster=cluster,
        task_definition=service["taskDefinition"],
        started_by=STARTED_BY,
        launch_type="FARGATE",
        platform_version="1.4.0",
        network_configuration=service["networkConfiguration"],
        overrides={
            "containerOverrides": [
                {
                    "name": service_name,
                    "command": (
                        [
                            "sh",
                            "-c",
                            "cd /app/nofos && poetry run python manage.py shell -c "
                            + shlex.quote(
                                Path(__file__)
                                .with_name(
                                    "verify_dev.py" if verify else "diagnose_dev.py"
                                )
                                .read_text()
                                + ("\nmain()" if verify else "")
                            ),
                        ]
                        if diagnose or verify
                        else COMMAND
                    ),
                }
            ]
        },
        count=1,
    )
    tasks = result.get("tasks", [])
    if not tasks:
        raise RuntimeError("Preparation task did not start.")
    task_arn = tasks[0]["taskArn"]
    print(f"{LABEL.capitalize()} preparation task: {task_arn}", flush=True)
    stopped = False
    try:
        if result.get("failures"):
            raise RuntimeError("AWS reported a task launch failure.")
        task = wait_for_task(cluster, task_arn)
        stopped = True
        app_containers = [
            c for c in task.get("containers", []) if c["name"] == service_name
        ]
        complete = False
        # CloudWatch delivery may lag the task stopping; bounded retries do not
        # rerun either database command.
        for _ in range(6):
            try:
                complete = read_counts(
                    options, service_name, task_arn, diagnose=diagnose, verify=verify
                )
            except RuntimeError:
                pass
            if complete:
                break
            time.sleep(5)
        if len(app_containers) != 1 or app_containers[0].get("exitCode") != 0:
            raise RuntimeError(
                "Preparation failed. Keep Constance disabled; inspect the task's CloudWatch logs privately."
            )
        if not complete:
            raise RuntimeError(
                "Could not confirm read-only history inspection output; no enablement is authorized."
                if diagnose or verify
                else "Could not confirm completeness and zero unresolved ownership from logs. Keep Constance disabled and inspect the task."
            )
        message = (
            f"Read-only {LABEL} diagnosis complete. Constance is unchanged; this does not authorize enabling indexed history."
            if diagnose or verify
            else COMPLETION_MESSAGE.format(
                label=LABEL.capitalize(), environment=LABEL
            )
        )
        print(message, flush=True)
        if os.environ.get("GITHUB_STEP_SUMMARY"):
            with Path(os.environ["GITHUB_STEP_SUMMARY"]).open("a") as summary:
                summary.write(f"{message}\n\nTask: `{task_arn}`\n")
    finally:
        if not stopped:
            try:
                aws(
                    "ecs",
                    "stop-task",
                    cluster=cluster,
                    task=task_arn,
                    reason="Dev history preparation interrupted or timed out",
                )
                print(
                    "Task stop requested. Confirm STOPPED before retrying.", flush=True
                )
            except Exception:
                print(
                    f"Could not stop task {task_arn}. An operator must confirm it stopped before retrying.",
                    file=sys.stderr,
                )


def interrupted(signum, frame):
    raise RuntimeError("Preparation interrupted; requesting task cleanup.")


def install_interruption_handlers():
    signal.signal(signal.SIGTERM, interrupted)
    signal.signal(signal.SIGINT, interrupted)


if __name__ == "__main__":
    install_interruption_handlers()
    try:
        prepare()
    except Exception as error:
        print(f"Preparation failed: {error}", file=sys.stderr)
        sys.exit(1)
