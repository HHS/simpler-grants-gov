"""Emit a validated, aggregate-only report for the NOFO metrics dry run."""

import json
import re
from io import StringIO


MARKER = "NOFO_METRICS_DRY_RUN "
OUTCOMES = (
    "filled",
    "updated",
    "unchanged",
    "kept after source loss",
    "recalculated after source loss",
    "skipped",
)


def count(pattern, output):
    match = re.search(pattern, output, re.MULTILINE)
    if not match:
        raise RuntimeError("Metrics command did not produce its expected aggregate output.")
    return int(match.group(1))


def report(first_download_output, active_time_output):
    invariant_output = active_time_output.partition("Invariant failures:\n")[2].partition(
        "Median staff hours by OpDiv (NOFOs counted):\n"
    )[0]
    if not re.fullmatch(r"(?:  none\n|(?:  [^\n]+: \d+\n)+)", invariant_output):
        raise RuntimeError("Metrics command did not produce its expected aggregate output.")
    return {
        "first_download": {
            "imported_at": count(
                r"^Would update imported_at on (\d+) NOFOs$", first_download_output
            ),
            "first_download_at": count(
                r"^Would update first_download_at on (\d+) NOFOs$",
                first_download_output,
            ),
            "excluded_download_events_full_history": count(
                r"^downloads by Bloomworks or staging accounts, not counted: (\d+)$",
                first_download_output,
            ),
            "candidate_excluded_first_download_corrections": count(
                r"^Would replace a Bloomworks or staging first download on (\d+) NOFOs$",
                first_download_output,
            ),
        },
        "active_time": {
            "preview_scope": "persisted_timestamps_only",
            "outcomes": {
                outcome: count(
                    rf"^  {re.escape(outcome)}: (\d+)$", active_time_output
                )
                for outcome in OUTCOMES
            },
            "missed_triggers": count(
                r"^Missed triggers \(updated; expected 0 after live capture\): (\d+)$",
                active_time_output,
            ),
            "no_eligible_saves": count(
                r"^NOFOs with no eligible saves: (\d+)$", active_time_output
            ),
            "invariant_failures": 0
            if invariant_output == "  none\n"
            else sum(
                int(value)
                for value in re.findall(
                    r"^  [^\n]+: (\d+)\n", invariant_output, re.MULTILINE
                )
            ),
        },
    }


def main():
    from constance import config
    from django.core.management import call_command

    if (
        config.DOCUMENT_HISTORY_INDEX_ENABLED
        or config.BUILDER_METRICS_ACTIVE_TIME_ENABLED
    ):
        raise RuntimeError("Keep production history and metrics switches disabled.")

    first_download = StringIO()
    call_command(
        "backfill_metrics_first_download",
        "--since",
        "2026-09-01",
        "--dry-run",
        stdout=first_download,
    )
    active_time = StringIO()
    call_command(
        "backfill_active_time",
        "--since",
        "2026-09-01",
        "--dry-run",
        stdout=active_time,
    )
    print(
        MARKER
        + json.dumps(
            report(first_download.getvalue(), active_time.getvalue()), sort_keys=True
        )
    )
