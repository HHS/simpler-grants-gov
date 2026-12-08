"""Apply the reviewed NOFO metrics backfill and emit aggregate-only results."""

import json
import re
from io import StringIO

MARKER = "NOFO_METRICS_WRITE "
SINCE = "2026-09-01"
OUTCOMES = (
    "filled",
    "updated",
    "unchanged",
    "kept after source loss",
    "recalculated after source loss",
    "skipped",
)
# The index check must happen before either write command.  The first-download
# command recalculates affected facts, so a later active-time check is too late
# to protect writes from an incomplete History index.
COMMANDS = (
    ("backfill_active_time", "--since", SINCE, "--dry-run"),
    ("backfill_metrics_first_download", "--since", SINCE),
    ("backfill_active_time", "--since", SINCE),
)


def count(pattern, output):
    match = re.search(pattern, output, re.MULTILINE)
    if not match:
        raise RuntimeError("Metrics command did not produce its expected aggregate output.")
    return int(match.group(1))


def active_time_report(output):
    invariant_output = output.partition("Invariant failures:\n")[2].partition(
        "Median staff hours by OpDiv (NOFOs counted):\n"
    )[0]
    if not re.fullmatch(r"(?:  none\n|(?:  [^\n]+: \d+\n)+)", invariant_output):
        raise RuntimeError("Metrics command did not produce its expected aggregate output.")
    return {
        "outcomes": {
            outcome: count(rf"^  {re.escape(outcome)}: (\d+)$", output)
            for outcome in OUTCOMES
        },
        "missed_triggers": count(
            r"^Missed triggers \(updated; expected 0 after live capture\): (\d+)$",
            output,
        ),
        "no_eligible_saves": count(r"^NOFOs with no eligible saves: (\d+)$", output),
        "invariant_failures": 0
        if invariant_output == "  none\n"
        else sum(
            int(value)
            for value in re.findall(r"^  [^\n]+: (\d+)\n", invariant_output, re.MULTILINE)
        ),
    }


def report(first_download_output, active_time_output):
    return {
        "first_download": {
            "imported_at": count(
                r"^Updated imported_at on (\d+) NOFOs$", first_download_output
            ),
            "first_download_at": count(
                r"^Updated first_download_at on (\d+) NOFOs$", first_download_output
            ),
            "excluded_download_events_full_history": count(
                r"^downloads by Bloomworks or staging accounts, not counted: (\d+)$",
                first_download_output,
            ),
            "candidate_excluded_first_download_corrections": count(
                r"^Replaced a Bloomworks or staging first download on (\d+) NOFOs$",
                first_download_output,
            ),
        },
        "active_time": {
            "write_scope": "first_download_then_active_time",
            **active_time_report(active_time_output),
        },
    }


def run_backfill(call_command):
    """Validate the precheck before applying either production write."""
    pre_write_output = StringIO()
    call_command(*COMMANDS[0], stdout=pre_write_output)
    # Validate the pre-write check's aggregate format and fail closed if its
    # invariants changed after the separately reviewed dry run.
    if active_time_report(pre_write_output.getvalue())["invariant_failures"]:
        raise RuntimeError("Active-time invariants failed before metrics writes.")

    first_download_output = StringIO()
    call_command(*COMMANDS[1], stdout=first_download_output)
    active_time_output = StringIO()
    call_command(*COMMANDS[2], stdout=active_time_output)
    return report(first_download_output.getvalue(), active_time_output.getvalue())


def main():
    from constance import config
    from django.core.management import call_command

    if (
        config.DOCUMENT_HISTORY_INDEX_ENABLED
        or config.BUILDER_METRICS_ACTIVE_TIME_ENABLED
    ):
        raise RuntimeError("Keep production history and metrics switches disabled.")

    print(MARKER + json.dumps(run_backfill(call_command), sort_keys=True))
