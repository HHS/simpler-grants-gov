#
# One-off helper for manually testing Applications list pagination (#6832).
# Creates many applications owned by the local "no_org_user" so the
# /workspace/applications page has several pages to click through.
#
# Usage (from the api folder, after `make db-seed-local`):
#   docker compose run --rm grants-api python3 -m tests.lib.seed_many_applications
#   docker compose run --rm grants-api python3 -m tests.lib.seed_many_applications 120
#

import logging
import sys
import uuid

import src.adapters.db
import src.logs
import tests.src.db.models.factories as factories
from src.db.models.user_models import User

logger = logging.getLogger(__name__)

# Matches the "no_org_user" created by seed_orgs_and_users.py
NO_ORG_USER_ID = uuid.UUID("a3f77afe-c293-414b-a2c0-53c1be5f2936")
DEFAULT_COUNT = 60


def seed_many_applications(count: int = DEFAULT_COUNT) -> None:
    with src.logs.init("seed_many_applications"):
        db_client = src.adapters.db.PostgresDBClient()

        with db_client.get_session() as db_session:
            factories._db_session = db_session

            user = db_session.get(User, NO_ORG_USER_ID)
            if user is None:
                raise RuntimeError("no_org_user not found. Run `make db-seed-local` first.")

            for i in range(count):
                factories.ApplicationUserFactory.create(
                    user=user,
                    as_owner=True,
                    application__application_name=f"Pagination test application {i + 1}",
                )

            db_session.commit()
            logger.info("Created %i applications for no_org_user", count)


if __name__ == "__main__":
    seed_many_applications(int(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_COUNT)
