"""Production dry-run entry-point tests without AWS or Terraform access."""

import importlib.util
from pathlib import Path
import sys
import unittest
from unittest.mock import patch


scripts = Path(__file__).resolve().parents[1]
with patch.object(sys, "path", [str(scripts), *sys.path]):
    source_spec = importlib.util.spec_from_file_location(
        "metrics_dry_run_source", scripts / "metrics_dry_run_source.py"
    )
    source = importlib.util.module_from_spec(source_spec)
    source_spec.loader.exec_module(source)
    sys.modules["metrics_dry_run_source"] = source
    production_spec = importlib.util.spec_from_file_location(
        "metrics_dry_run_prod", scripts / "metrics_dry_run_prod.py"
    )
    production = importlib.util.module_from_spec(production_spec)
    production_spec.loader.exec_module(production)
    sys.modules.pop("metrics_dry_run_source", None)
    sys.modules.pop("prepare_dev", None)


class ProductionMetricsDryRunTests(unittest.TestCase):
    def test_command_is_fixed_to_dry_run_metrics_window(self):
        command = production.shared.COMMAND[2]
        self.assertIn("backfill_metrics_first_download", command)
        self.assertIn("backfill_active_time", command)
        self.assertIn("--dry-run", command)
        self.assertIn("2026-09-01", command)
        self.assertFalse(production.shared.REQUIRE_ZERO_UNRESOLVED_OWNERSHIP)

    def test_validated_report_requires_the_full_aggregate_schema(self):
        message = source.MARKER + '{"active_time":{"invariant_failures":0,"missed_triggers":0,"no_eligible_saves":0,"outcomes":{"filled":0,"kept after source loss":0,"recalculated after source loss":0,"skipped":0,"unchanged":0,"updated":0},"preview_scope":"persisted_timestamps_only"},"first_download":{"candidate_excluded_first_download_corrections":0,"excluded_download_events_full_history":0,"first_download_at":0,"imported_at":0}}'
        self.assertTrue(production.validated_report(message))
        self.assertFalse(
            production.validated_report(
                message.replace(',"excluded_download_events_full_history":0', "")
            )
        )
        self.assertFalse(production.validated_report(source.MARKER + "{}"))
