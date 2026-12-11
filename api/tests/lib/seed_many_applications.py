#
# Seed applications for a local mock OAuth user to manually test PaginatedTable (#8011 / #6832).
#
# Run from the `api` folder after `make db-seed-local`:
#   make seed-many-applications
#   make seed-many-applications args="--count 60 --user no_org_user"
#

import logging
from datetime import timedelta

import click
from sqlalchemy import select

import src.adapters.db as db
import src.logs
import tests.src.db.models.factories as factories
from src.adapters.db import PostgresDBClient
from src.constants.lookup_constants import ApplicationStatus
from src.db.models.agency_models import Agency
from src.db.models.competition_models import Application
from src.db.models.user_models import LinkExternalUser, User
from src.util import datetime_util
from src.util.local import error_if_not_local

logger = logging.getLogger(__name__)

DEFAULT_OAUTH_LOGIN = "no_org_user"
DEFAULT_APPLICATION_COUNT = 60


def create_applications_for_user(
    db_session: db.Session, oauth_login: str, count: int
) -> list[Application]:
    """Create `count` applications owned by the mock OAuth user with descending created_at."""
    user = db_session.execute(
        select(User)
        .join(LinkExternalUser, LinkExternalUser.user_id == User.user_id)
        .where(LinkExternalUser.external_user_id == oauth_login)
    ).scalar_one_or_none()

    if user is None:
        raise click.ClickException(
            f"No user found with OAuth login '{oauth_login}', "
            "run 'make db-seed-local' or login as that user first"
        )

    agency = db_session.execute(
        select(Agency).where(Agency.is_test_agency.is_(False)).order_by(Agency.agency_code).limit(1)
    ).scalar_one_or_none()
    if agency is None:
        agency = factories.AgencyFactory.create()

    opportunity = factories.OpportunityFactory.create(
        agency_code=agency.agency_code,
        agency_id=agency.agency_id,
        opportunity_title="Simpler Grants Pagination Test Opportunity",
    )
    competition = factories.CompetitionFactory.create(opportunity=opportunity)

    now = datetime_util.utcnow()
    created_apps: list[Application] = []
    for idx in range(1, count + 1):
        status = ApplicationStatus.SUBMITTED if idx % 3 == 0 else ApplicationStatus.IN_PROGRESS
        created_at = now - timedelta(minutes=(count - idx + 1))
        app = factories.ApplicationFactory.create(
            competition=competition,
            application_name=f"Pagination test application {idx}",
            application_status=status,
            created_at=created_at,
            updated_at=created_at,
        )
        factories.ApplicationUserFactory.create(
            user=user,
            application=app,
            as_owner=True,
        )
        created_apps.append(app)

    logger.info(
        "Seeded applications for local pagination testing",
        extra={"oauth_login": oauth_login, "count": len(created_apps)},
    )
    return created_apps


@click.command()
@click.option(
    "--user",
    "-u",
    "oauth_login",
    default=DEFAULT_OAUTH_LOGIN,
    show_default=True,
    help="Mock OAuth login of the user to receive seeded applications",
)
@click.option(
    "--count",
    "-n",
    default=DEFAULT_APPLICATION_COUNT,
    show_default=True,
    type=click.IntRange(min=1),
    help="Number of applications to seed for pagination testing",
)
def seed_many_applications(oauth_login: str, count: int) -> None:
    with src.logs.init("seed_many_applications"):
        error_if_not_local()
        db_client = PostgresDBClient()
        with db_client.get_session() as db_session:
            factories._db_session = db_session
            create_applications_for_user(db_session, oauth_login=oauth_login, count=count)
            db_session.commit()


if __name__ == "__main__":
    seed_many_applications()
