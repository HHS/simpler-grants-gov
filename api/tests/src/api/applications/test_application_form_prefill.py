from src.constants.lookup_constants import Privilege
from tests.lib.application_test_utils import create_user_in_app
from tests.src.db.models.factories import ApplicationFormFactory, CompetitionFormFactory

PREFILL_RULE_SCHEMA = {
    "animals_used": {
        "gg_pre_population": {
            "rule": "prefill",
            "expression": {"$get": "common.research.animals_used"},
        }
    }
}


def add_application_form(application, form, answers):
    competition_form = CompetitionFormFactory.create(competition=application.competition, form=form)
    return ApplicationFormFactory.create(
        application=application, competition_form=competition_form, application_response=answers
    )


def test_saving_source_form_updates_dependent_form(
    client, enable_factory_create, seed_form_registry, db_session, create_test_form
):
    _user, application, token = create_user_in_app(
        db_session, privileges=[Privilege.MODIFY_APPLICATION]
    )
    source_form = create_test_form(form_name="Source Form")
    source_form.common_mapping = {"root": {"research": {"animals_used": {"$get": "animals.used"}}}}
    dependent_form = create_test_form(
        form_name="Dependent Form", form_rule_schema=PREFILL_RULE_SCHEMA
    )
    dependent_form.prefill_sources = [source_form.form_id]

    add_application_form(application, source_form, {})
    dependent = add_application_form(application, dependent_form, {"animals_used": True})

    response = client.put(
        f"/alpha/applications/{application.application_id}/forms/{source_form.form_id}",
        json={"application_response": {"animals": {"used": False}}},
        headers={"X-SGG-Token": token},
    )

    assert response.status_code == 200
    db_session.refresh(dependent)
    assert dependent.application_response == {"animals_used": False}


def test_saving_source_form_without_value_clears_dependent_field(
    client, enable_factory_create, seed_form_registry, db_session, create_test_form
):
    _user, application, token = create_user_in_app(
        db_session, privileges=[Privilege.MODIFY_APPLICATION]
    )
    source_form = create_test_form(form_name="Source Form")
    source_form.common_mapping = {"root": {"research": {"animals_used": {"$get": "animals.used"}}}}
    dependent_form = create_test_form(
        form_name="Dependent Form", form_rule_schema=PREFILL_RULE_SCHEMA
    )
    dependent_form.prefill_sources = [source_form.form_id]

    add_application_form(application, source_form, {"animals": {"used": True}})
    dependent = add_application_form(application, dependent_form, {"animals_used": True})

    response = client.put(
        f"/alpha/applications/{application.application_id}/forms/{source_form.form_id}",
        json={"application_response": {}},
        headers={"X-SGG-Token": token},
    )

    assert response.status_code == 200
    db_session.refresh(dependent)
    assert dependent.application_response == {}


def test_saving_unlisted_form_leaves_dependent_form_unchanged(
    client, enable_factory_create, seed_form_registry, db_session, create_test_form
):
    _user, application, token = create_user_in_app(
        db_session, privileges=[Privilege.MODIFY_APPLICATION]
    )
    other_form = create_test_form(form_name="Other Form")
    other_form.common_mapping = {"root": {"research": {"animals_used": {"$get": "animals.used"}}}}
    dependent_form = create_test_form(
        form_name="Dependent Form", form_rule_schema=PREFILL_RULE_SCHEMA
    )

    add_application_form(application, other_form, {})
    dependent = add_application_form(application, dependent_form, {"animals_used": True})

    response = client.put(
        f"/alpha/applications/{application.application_id}/forms/{other_form.form_id}",
        json={"application_response": {"animals": {"used": False}}},
        headers={"X-SGG-Token": token},
    )

    assert response.status_code == 200
    db_session.refresh(dependent)
    assert dependent.application_response == {"animals_used": True}
