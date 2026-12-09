"""Production write entry-point tests without AWS or Terraform access."""

import importlib.util
import os
from pathlib import Path
import sys
import unittest
from unittest.mock import patch


scripts = Path(__file__).resolve().parents[1]
with patch.object(sys, "path", [str(scripts), *sys.path]):
    write_spec = importlib.util.spec_from_file_location(
        "metrics_write_source", scripts / "metrics_write_source.py"
    )
    source = importlib.util.module_from_spec(write_spec)
    write_spec.loader.exec_module(source)
    sys.modules["metrics_write_source"] = source
    production_spec = importlib.util.spec_from_file_location(
        "metrics_write_prod", scripts / "metrics_write_prod.py"
    )
    production = importlib.util.module_from_spec(production_spec)
    production_spec.loader.exec_module(production)
    sys.modules.pop("metrics_write_source", None)
    sys.modules.pop("prepare_dev", None)


class ProductionMetricsWriteTests(unittest.TestCase):
    def test_command_uses_the_ordered_write_source(self):
        command = production.shared.COMMAND[2]
        self.assertIn("backfill_metrics_first_download", command)
        self.assertIn("backfill_active_time", command)
        self.assertFalse(production.shared.REQUIRE_ZERO_UNRESOLVED_OWNERSHIP)

    def test_validated_report_requires_the_full_aggregate_schema(self):
        message = source.MARKER + '{"active_time":{"invariant_failures":0,"missed_triggers":0,"no_eligible_saves":0,"outcomes":{"filled":0,"kept after source loss":0,"recalculated after source loss":0,"skipped":0,"unchanged":0,"updated":0},"write_scope":"first_download_then_active_time"},"first_download":{"candidate_excluded_first_download_corrections":0,"excluded_download_events_full_history":0,"first_download_at":0,"imported_at":0}}'
        self.assertTrue(production.validated_report(message))
        self.assertFalse(
            production.validated_report(
                message.replace(',"excluded_download_events_full_history":0', "")
            )
        )
        self.assertFalse(production.validated_report(source.MARKER + "{}"))

    def test_validated_report_rejects_final_invariant_failures(self):
        message = source.MARKER + '{"active_time":{"invariant_failures":1,"missed_triggers":0,"no_eligible_saves":0,"outcomes":{"filled":0,"kept after source loss":0,"recalculated after source loss":0,"skipped":0,"unchanged":0,"updated":0},"write_scope":"first_download_then_active_time"},"first_download":{"candidate_excluded_first_download_corrections":0,"excluded_download_events_full_history":0,"first_download_at":0,"imported_at":0}}'
        self.assertFalse(production.validated_report(message))

    def test_main_rejects_a_non_apply_confirmation_before_aws_access(self):
        with patch.dict(os.environ, {"NOFO_METRICS_WRITE_APPROVED": "review"}):
            with self.assertRaisesRegex(RuntimeError, "Choose apply"):
                production.main()
