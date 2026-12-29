"""Run only the dedicated, Terraform-pinned DEV task. No object data in Actions."""

import os
import re
import signal
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from nofo_history import prepare_dev as ecs

ACCOUNT = "061664787759"
SERVICE = "nofos-infra-dev"
STARTED_BY = "nofo-as-verify-dev"


class VerificationError(RuntimeError):
    """Only fixed, operator-facing messages. Never include AWS or Terraform output."""


def verify():
    if ecs.aws("sts", "get-caller-identity").get("Account") != ACCOUNT:
        raise VerificationError("Unexpected account. Check the DEV workflow role.")
    try:
        subprocess.run(
            ["./bin/terraform-init", ecs.MODULE, "infra-dev"],
            capture_output=True,
            check=True,
            timeout=120,
        )
        definition = ecs.output("announcement_services_verify_task_arn")
        if not re.fullmatch(
            rf"arn:aws:ecs:us-east-1:{ACCOUNT}:task-definition/{SERVICE}-as-verify:[1-9][0-9]*",
            definition,
        ):
            raise VerificationError("Check the deployed DEV verification task revision.")
        cluster = ecs.output("service_cluster_name")
    except (OSError, subprocess.SubprocessError):
        raise VerificationError(
            "Terraform setup or output unavailable. Check DEV state access and the approved opt-in."
        ) from None
    service = ecs.require_stable_service(cluster, SERVICE)
    network = service["networkConfiguration"]
    if network["awsvpcConfiguration"]["assignPublicIp"] != "DISABLED":
        raise VerificationError("Expected private networking. Check the DEV service.")
    ecs.require_no_preparation(cluster, definition, started_by=STARTED_BY)
    result = ecs.aws(
        "ecs",
        "run-task",
        cluster=cluster,
        task_definition=definition,
        started_by=STARTED_BY,
        launch_type="FARGATE",
        platform_version="1.4.0",
        network_configuration=network,
        count=1,
    )
    tasks = result.get("tasks", [])
    if len(tasks) != 1:
        raise VerificationError(
            "Launch unconfirmed. Check ECS task status before retrying."
        )
    arn = tasks[0]["taskArn"]
    try:
        if result.get("failures"):
            raise RuntimeError("Unexpected task launch result")
        task = ecs.wait_for_task(cluster, arn, timeout_seconds=300)
    except BaseException:
        ecs.aws(
            "ecs",
            "stop-task",
            cluster=cluster,
            task=arn,
            reason="DEV check interrupted",
        )
        raise
    # ECS can inject a managed monitoring sidecar. Only the verifier's
    # own exit code establishes whether both conditional reads passed.
    exits = [c.get("exitCode") for c in task["containers"] if c["name"] == "as-verify"]
    if (
        task.get("taskDefinitionArn") != definition
        or task.get("stopCode") != "EssentialContainerExited"
        or exits != [0]
    ):
        raise VerificationError(
            "Task stopped without verified success. Check the image, role and sample configuration privately."
        )


def interrupt(*_):
    raise KeyboardInterrupt


def main():
    try:
        verify()
    except VerificationError as error:
        sys.exit(str(error))
    except (Exception, KeyboardInterrupt):
        sys.exit(
            "DEV check not verified. Confirm configuration and task status privately before retrying."
        )
    print("Both DEV sample reads verified. No import or submission receipt was produced.")


if __name__ == "__main__":
    if (
        len(sys.argv) != 1
        or os.getenv("GITHUB_REF") != "refs/heads/main"
        or os.getenv("GITHUB_REPOSITORY") != "HHS/simpler-grants-gov"
        or os.getenv("GITHUB_EVENT_NAME") != "workflow_dispatch"
    ):
        sys.exit("Only manual dispatch on main is supported.")
    signal.signal(signal.SIGTERM, interrupt)
    main()
