#
# Create applications for a local user so the application list paginates.
#
# The list shows 25 applications per page, newest first. The default of 60
# applications is three pages.
#
#   make db-seed-local
#   make seed-user-applications
#   make seed-user-applications args="--user no_org_user --count 60"
#
# Then sign in as that mock user and open /workspace/applications.
# /workspace/applications?page=99 shows the last page and the correction notice.

import logging
from datetime import UTC, datetime, timedelta

import click
from sqlalchemy import select

import src.adapters.db as db
import src.logs
import tests.src.db.models.factories as factories
from src.adapters.db import PostgresDBClient
from src.db.models.user_models import LinkExternalUser, User
from src.util.local import error_if_not_local

logger = logging.getLogger(__name__)

DEFAULT_OAUTH_LOGIN = "no_org_user"


def _user_for_login(db_session: db.Session, oauth_login: str) -> User:
    user = db_session.execute(
        select(User)
        .join(LinkExternalUser, LinkExternalUser.user_id == User.user_id)
        .where(LinkExternalUser.external_user_id == oauth_login)
    ).scalar_one_or_none()
    if user is None:
        raise click.ClickException(
            f"No user found with OAuth login '{oauth_login}'. "
            "Run 'make db-seed-local' or sign in as that user first."
        )
    return user


def create_applications(db_session: db.Session, user: User, count: int) -> None:
    """Attach `count` individual applications to `user`, newest created last."""
    competition = factories.CompetitionFactory.create(is_simpler_grants_enabled=True)
    now = datetime.now(UTC)
    for index in range(count):
        created_at = now - timedelta(minutes=count - index)
        application = factories.ApplicationFactory.create(
            competition=competition,
            application_name=f"Pagination test application {index + 1}",
            created_at=created_at,
            updated_at=created_at,
        )
        factories.ApplicationUserFactory.create(
            user=user,
            application=application,
            as_owner=True,
        )
    logger.info(
        "Created applications for pagination testing",
        extra={"count": count, "user_id": str(user.user_id)},
    )


@click.command()
@click.option(
    "--user",
    "-u",
    "oauth_login",
    default=DEFAULT_OAUTH_LOGIN,
    show_default=True,
    help="Mock OAuth login of the user who should own the applications",
)
@click.option(
    "--count",
    "-n",
    default=60,
    show_default=True,
    type=click.IntRange(min=1),
    help="How many applications to create",
)
def seed_user_applications(oauth_login: str, count: int) -> None:
    with src.logs.init("seed_user_applications"):
        error_if_not_local()
        db_client = PostgresDBClient()
        with db_client.get_session() as db_session:
            factories._db_session = db_session
            user = _user_for_login(db_session, oauth_login)
            create_applications(db_session, user, count)
            db_session.commit()
            click.echo(
                f"Created {count} applications for {oauth_login}. "
                "Open /workspace/applications while signed in as that user."
            )


if __name__ == "__main__":
    seed_user_applications()
