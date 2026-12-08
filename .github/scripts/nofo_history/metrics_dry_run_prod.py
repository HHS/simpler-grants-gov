"""Run the fixed, dry-run-only NOFO metrics backfill on the deployed production task."""

import json
import shlex
from pathlib import Path

import metrics_dry_run_source as source
import prepare_dev as shared


shared.ENVIRONMENT = "prod"
shared.LABEL = "production metrics"
shared.STARTED_BY = "nofo-metrics-prod-dry-run"
shared.SUCCESS = "NOFO_METRICS_DRY_RUN_COMPLETE"
shared.REQUIRE_ZERO_UNRESOLVED_OWNERSHIP = False
shared.COMPLETION_MESSAGE = (
    "Production metrics dry run passed. No metrics records or Constance switches were "
    "changed; active-time outcomes cover only persisted timestamps, while pending "
    "timestamp updates are reported separately. Review the aggregate report before "
    "authorizing a separate write run."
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
                "preview_scope",
                "outcomes",
                "missed_triggers",
                "no_eligible_saves",
                "invariant_failures",
            }
            and active_time["preview_scope"] == "persisted_timestamps_only"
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
    + shlex.quote(Path(__file__).with_name("metrics_dry_run_source.py").read_text() + "\nmain()"),
]


def main():
    shared.install_interruption_handlers()
    shared.prepare()


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Production metrics dry run failed: {error}", file=shared.sys.stderr)
        raise SystemExit(1)
