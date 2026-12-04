"""Run the fixed history preparation on the deployed NOFO production task.

The shared runner owns the safeguards: it requires a stable service, serializes
preparation tasks, uses bounded batches, waits for a successful completeness
check, and stops the task if the workflow is interrupted.
"""

import prepare_dev as shared


shared.ENVIRONMENT = "prod"
shared.LABEL = "production"
shared.STARTED_BY = "nofo-history-prod"
METRICS_SINCE = "2026-09-01"
shared.SUCCESS = (
    f"Document audit index scoped check complete since {METRICS_SINCE}: "
    "0 events missing. This does not verify full-history readiness; run --check "
    "without --since before enabling indexed history reads."
)
shared.COMPLETION_MESSAGE = (
    "Production scoped backfill and completeness check passed. Constance is unchanged; "
    "keep DOCUMENT_HISTORY_INDEX_ENABLED disabled until an unscoped completeness check "
    "passes."
)
shared.COMMAND = [
    "sh",
    "-c",
    "cd /app/nofos && "
    "poetry run python manage.py shell -c "
    "'from constance import config; import sys; "
    'sys.exit("Keep DOCUMENT_HISTORY_INDEX_ENABLED disabled") '
    "if config.DOCUMENT_HISTORY_INDEX_ENABLED else None' && "
    "poetry run python manage.py backfill_document_audit_index --chunk-size 100 "
    f"--since {METRICS_SINCE} && "
    "poetry run python manage.py backfill_document_audit_index --check "
    f"--since {METRICS_SINCE}",
]


def main():
    shared.install_interruption_handlers()
    shared.prepare()


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Production preparation failed: {error}", file=shared.sys.stderr)
        raise SystemExit(1)
