"""Tests for the ordered, aggregate-only production metrics write source."""

import importlib.util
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


FIRST_DOWNLOAD = """Updated imported_at on 3 NOFOs
Updated first_download_at on 4 NOFOs
downloads by Bloomworks or staging accounts, not counted: 5
Replaced a Bloomworks or staging first download on 6 NOFOs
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
Median staff hours by OpDiv (NOFOs counted):
"""


class MetricsWriteSourceTests(unittest.TestCase):
    def test_checks_the_index_before_either_write(self):
        self.assertEqual(
            source.COMMANDS,
            (
                ("backfill_active_time", "--since", "2026-09-01", "--dry-run"),
                ("backfill_metrics_first_download", "--since", "2026-09-01"),
                ("backfill_active_time", "--since", "2026-09-01"),
            ),
        )

    def test_report_marks_the_ordered_write_scope(self):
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
                    "write_scope": "first_download_then_active_time",
                    "outcomes": dict(zip(source.OUTCOMES, range(1, 7))),
                    "missed_triggers": 2,
                    "no_eligible_saves": 7,
                    "invariant_failures": 0,
                },
            },
        )

    def test_failed_precheck_prevents_both_write_commands(self):
        calls = []

        def call_command(*command, stdout):
            calls.append(command)
            stdout.write(ACTIVE_TIME.replace("  none\n", "  failure: 1\n"))

        with self.assertRaisesRegex(RuntimeError, "invariants failed"):
            source.run_backfill(call_command)

        self.assertEqual(calls, [source.COMMANDS[0]])

    def test_malformed_precheck_prevents_both_write_commands(self):
        calls = []

        def call_command(*command, stdout):
            calls.append(command)
            stdout.write("Malformed output\n")

        with self.assertRaisesRegex(RuntimeError, "expected aggregate output"):
            source.run_backfill(call_command)

        self.assertEqual(calls, [source.COMMANDS[0]])

    def test_report_rejects_missing_corrected_endpoint_output(self):
        with self.assertRaisesRegex(RuntimeError, "expected aggregate output"):
            source.report(
                FIRST_DOWNLOAD.replace(
                    "Replaced a Bloomworks or staging first download on 6 NOFOs\n",
                    "",
                ),
                ACTIVE_TIME,
            )
