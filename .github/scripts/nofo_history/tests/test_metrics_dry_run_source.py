"""Tests for the aggregate-only metrics dry-run report."""

import importlib.util
from pathlib import Path
import unittest


spec = importlib.util.spec_from_file_location(
    "metrics_dry_run_source",
    Path(__file__).resolve().parents[1] / "metrics_dry_run_source.py",
)
source = importlib.util.module_from_spec(spec)
spec.loader.exec_module(source)


FIRST_DOWNLOAD = """import events: 12
Would update imported_at on 3 NOFOs
Would update first_download_at on 4 NOFOs
downloads by Bloomworks or staging accounts, not counted: 5
Would replace a Bloomworks or staging first download on 6 NOFOs
"""
ACTIVE_TIME = """NOFOs by outcome:
  filled: 1
  updated: 2
  unchanged: 3
  kept after source loss: 4
  recalculated after source loss: 5
  skipped: 6
Missed triggers (updated; expected 0 after live capture): 2
Source loss (records deleted): 4 kept, 5 recalculated for an earlier download
NOFOs with no eligible saves: 7
Invariant failures:
  none
"""


class MetricsDryRunSourceTests(unittest.TestCase):
    def test_report_returns_only_aggregate_fields(self):
        self.assertEqual(
            source.report(FIRST_DOWNLOAD, ACTIVE_TIME),
            {
                "first_download": {
                    "imported_at": 3,
                    "first_download_at": 4,
                    "excluded_download_events_full_history": 5,
                    "candidate_excluded_first_download_corrections": 6,
                },
                "active_time": {
                    "preview_scope": "persisted_timestamps_only",
                    "outcomes": dict(zip(source.OUTCOMES, range(1, 7))),
                    "missed_triggers": 2,
                    "no_eligible_saves": 7,
                    "invariant_failures": 0,
                },
            },
        )

    def test_report_rejects_missing_required_output(self):
        with self.assertRaisesRegex(RuntimeError, "expected aggregate output"):
            source.report(FIRST_DOWNLOAD, ACTIVE_TIME.replace("  filled: 1\n", ""))

    def test_report_rejects_missing_corrected_endpoint_output(self):
        with self.assertRaisesRegex(RuntimeError, "expected aggregate output"):
            source.report(
                FIRST_DOWNLOAD.replace(
                    "Would replace a Bloomworks or staging first download on 6 NOFOs\n",
                    "",
                ),
                ACTIVE_TIME,
            )

    def test_report_rejects_missing_invariant_output(self):
        with self.assertRaisesRegex(RuntimeError, "expected aggregate output"):
            source.report(FIRST_DOWNLOAD, ACTIVE_TIME.split("Invariant failures:")[0])

    def test_report_rejects_malformed_invariant_output(self):
        with self.assertRaisesRegex(RuntimeError, "expected aggregate output"):
            source.report(FIRST_DOWNLOAD, ACTIVE_TIME.replace("  none\n", "  malformed\n"))

    def test_report_sums_invariant_failure_counts(self):
        report = source.report(
            FIRST_DOWNLOAD,
            ACTIVE_TIME.replace(
                "  none\n",
                "  team time exceeds elapsed time: 7\n"
                "  team time exceeds staff time: 3\n",
            ),
        )
        self.assertEqual(report["active_time"]["invariant_failures"], 10)
