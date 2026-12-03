"""Run the fixed history preparation on the deployed NOFO production task.

The shared runner owns the safeguards: it requires a stable service, serializes
preparation tasks, uses bounded batches, waits for a successful completeness
check, and stops the task if the workflow is interrupted.
"""

import prepare_dev as shared


shared.ENVIRONMENT = "prod"
shared.LABEL = "production"
shared.STARTED_BY = "nofo-history-prod"


def main():
    shared.install_interruption_handlers()
    shared.prepare()


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Production preparation failed: {error}", file=shared.sys.stderr)
        raise SystemExit(1)
