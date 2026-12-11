import uuid

import click
import pytest

import tests.src.db.models.factories as factories
from src.constants.lookup_constants import ExternalUserType
from tests.lib.seed_many_applications import create_applications_for_user


def test_create_applications_for_user_seeds_expected_count(db_session, enable_factory_create):
    oauth_login = f"pagination_seed_{uuid.uuid4()}"
    factories.LinkExternalUserFactory.create(
        external_user_id=oauth_login, external_user_type=ExternalUserType.LOGIN_GOV
    )

    apps = create_applications_for_user(db_session, oauth_login=oauth_login, count=5)
    db_session.commit()

    assert len(apps) == 5
    assert apps[0].application_name == "Pagination test application 1"
    assert apps[-1].application_name == "Pagination test application 5"


def test_create_applications_for_user_errors_for_unknown_login(db_session):
    with pytest.raises(click.ClickException, match="No user found with OAuth login"):
        create_applications_for_user(db_session, oauth_login=f"missing_{uuid.uuid4()}", count=2)
