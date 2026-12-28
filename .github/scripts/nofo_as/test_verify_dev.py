import unittest
from contextlib import ExitStack
from unittest.mock import patch

import verify_dev as runner

ARN = f"arn:aws:ecs:us-east-1:{runner.ACCOUNT}:task-definition/nofos-infra-dev-as-verify:7"


class TestVerification(unittest.TestCase):
    def setUp(self):
        stack = ExitStack()
        self.addCleanup(stack.close)
        self.ecs = stack.enter_context(patch.object(runner, "ecs"))
        stack.enter_context(patch.object(runner, "subprocess"))
        self.ecs.output.side_effect = [ARN, "cluster"]
        self.network = {"awsvpcConfiguration": {"assignPublicIp": "DISABLED"}}
        self.ecs.require_stable_service.return_value = {
            "networkConfiguration": self.network
        }
        self.ecs.aws.side_effect = [
            {"Account": runner.ACCOUNT},
            {"tasks": [{"taskArn": "task"}]},
            {},
        ]
        self.task = {
            "taskDefinitionArn": ARN,
            "stopCode": "EssentialContainerExited",
            "containers": [{"name": "as-verify", "exitCode": 0}],
        }
        self.ecs.wait_for_task.return_value = self.task

    def test_fixed_definition_without_overrides(self):
        self.task["containers"].append({"name": "managed-sidecar"})
        runner.verify()
        self.ecs.aws.assert_called_with(
            "ecs",
            "run-task",
            cluster="cluster",
            task_definition=ARN,
            started_by=runner.STARTED_BY,
            launch_type="FARGATE",
            platform_version="1.4.0",
            network_configuration=self.network,
            count=1,
        )

    def test_sidecar_exit_alone_is_not_success(self):
        self.task["containers"] = [{"name": "managed-sidecar", "exitCode": 0}]
        with self.assertRaises(RuntimeError):
            runner.verify()

    def test_wrong_account(self):
        self.ecs.aws.side_effect = [{"Account": "other"}]
        with self.assertRaises(RuntimeError):
            runner.verify()
        self.ecs.output.assert_not_called()

    def test_not_verification_definition(self):
        self.ecs.output.side_effect = [ARN.replace("-as-verify", "")]
        with self.assertRaises(RuntimeError):
            runner.verify()
        self.assertEqual(self.ecs.aws.call_count, 1)

    def test_public_network(self):
        self.network["awsvpcConfiguration"]["assignPublicIp"] = "ENABLED"
        with self.assertRaises(RuntimeError):
            runner.verify()
        self.assertEqual(self.ecs.aws.call_count, 1)

    def test_failed_or_incomplete_task(self):
        for exit_code in [None, 1]:
            with self.subTest(exit_code=exit_code):
                self.ecs.output.side_effect = [ARN, "cluster"]
                self.ecs.aws.side_effect = [
                    {"Account": runner.ACCOUNT},
                    {"tasks": [{"taskArn": "task"}]},
                ]
                self.task["containers"][0]["exitCode"] = exit_code
                with self.assertRaises(RuntimeError):
                    runner.verify()

    def test_timeout_stops_only_launched_task(self):
        self.ecs.wait_for_task.side_effect = RuntimeError("timeout")
        with self.assertRaises(RuntimeError):
            runner.verify()
        self.ecs.aws.assert_called_with(
            "ecs",
            "stop-task",
            cluster="cluster",
            task="task",
            reason="DEV check interrupted",
        )
