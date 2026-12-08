"""Apply the reviewed September--December NOFO metrics backfill in production."""

import json
import os
import shlex
from pathlib import Path

import metrics_write_source as source
import prepare_dev as shared


shared.ENVIRONMENT = "prod"
shared.LABEL = "production metrics write"
shared.STARTED_BY = "nofo-metrics-prod-write"
shared.SUCCESS = "NOFO_METRICS_WRITE_COMPLETE"
shared.REQUIRE_ZERO_UNRESOLVED_OWNERSHIP = False
shared.COMPLETION_MESSAGE = (
    "Production metrics write passed. The report is aggregate-only; no Constance switches "
    "were changed. Review the results before authorizing any feature enablement."
)


def validated_report(message):
    if not message.startswith(source.MARKER):
        return False
    try:
        report = json.loads(message.removeprefix(source.MARKER))
        first_download = report["first_download"]
        active_time = report["active_time"]
        return (
            set(report) == {"first_download", "active_time"}
            and set(first_download)
            == {
                "imported_at",
                "first_download_at",
                "excluded_download_events_full_history",
                "candidate_excluded_first_download_corrections",
            }
            and set(active_time)
            == {
                "write_scope",
                "outcomes",
                "missed_triggers",
                "no_eligible_saves",
                "invariant_failures",
            }
            and active_time["write_scope"] == "first_download_then_active_time"
            and active_time["invariant_failures"] == 0
            and set(active_time["outcomes"]) == set(source.OUTCOMES)
            and all(
                type(value) is int and value >= 0
                for value in [
                    *first_download.values(),
                    *active_time["outcomes"].values(),
                    active_time["missed_triggers"],
                    active_time["no_eligible_saves"],
                    active_time["invariant_failures"],
                ]
            )
        )
    except (KeyError, TypeError, ValueError):
        return False


shared.RESULT_VALIDATOR = validated_report
shared.COMMAND = [
    "sh",
    "-c",
    "cd /app/nofos && poetry run python manage.py shell -c "
    + shlex.quote(Path(__file__).with_name("metrics_write_source.py").read_text() + "\nmain()"),
]


def main():
    if os.environ.get("NOFO_METRICS_WRITE_APPROVED") != "apply":
        raise RuntimeError("Choose apply in the reviewed production workflow.")
    shared.install_interruption_handlers()
    shared.prepare()


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Production metrics write failed: {error}", file=shared.sys.stderr)
        raise SystemExit(1)
