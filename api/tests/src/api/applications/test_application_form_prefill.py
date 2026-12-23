from unittest import mock

import pytest

import src.services.applications.update_application_form as update_module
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


@pytest.mark.parametrize(
    "source_answers",
    [
        pytest.param({"animals": {"used": False}, "notes": "Old"}, id="copied answer"),
        pytest.param({"animals": {"used": True}, "notes": "New"}, id="uncopied answer"),
    ],
)
def test_saving_source_form_validates_only_the_saved_form(
    client,
    enable_factory_create,
    seed_form_registry,
    db_session,
    create_test_form,
    source_answers,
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

    source = add_application_form(
        application, source_form, {"animals": {"used": True}, "notes": "Old"}
    )
    dependent = add_application_form(application, dependent_form, {"animals_used": True})

    with mock.patch.object(
        update_module,
        "validate_application_form",
        wraps=update_module.validate_application_form,
    ) as validate:
        response = client.put(
            f"/alpha/applications/{application.application_id}/forms/{source_form.form_id}",
            json={"application_response": source_answers},
            headers={"X-SGG-Token": token},
        )

    assert response.status_code == 200
    validated = [call.args[0].application_form_id for call in validate.call_args_list]
    assert validated == [source.application_form_id]
    db_session.refresh(dependent)
    assert dependent.application_response == {"animals_used": source_answers["animals"]["used"]}


def test_application_shows_dependent_form_status_from_prefilled_answers(
    client, enable_factory_create, seed_form_registry, db_session, create_test_form
):
    _user, application, token = create_user_in_app(
        db_session, privileges=[Privilege.MODIFY_APPLICATION, Privilege.VIEW_APPLICATION]
    )
    source_form = create_test_form(form_name="Source Form")
    source_form.common_mapping = {"root": {"research": {"animals_used": {"$get": "animals.used"}}}}
    dependent_form = create_test_form(
        form_name="Dependent Form",
        form_json_schema={
            "type": "object",
            "required": ["animals_used"],
            "properties": {"animals_used": {"type": "boolean"}},
        },
        form_rule_schema=PREFILL_RULE_SCHEMA,
    )
    dependent_form.prefill_sources = [source_form.form_id]

    add_application_form(application, source_form, {})
    dependent = add_application_form(application, dependent_form, {})

    response = client.put(
        f"/alpha/applications/{application.application_id}/forms/{source_form.form_id}",
        json={"application_response": {"animals": {"used": True}}},
        headers={"X-SGG-Token": token},
    )
    assert response.status_code == 200

    response = client.get(
        f"/alpha/applications/{application.application_id}",
        headers={"X-SGG-Token": token},
    )

    assert response.status_code == 200
    statuses = {
        form["application_form_id"]: form["application_form_status"]
        for form in response.json["data"]["application_forms"]
    }
    assert statuses[str(dependent.application_form_id)] == "complete"


def test_saving_unchanged_source_form_fills_stale_dependent_form(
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

    # Store the dependent form without the copied answer. Forms saved before a prefill rule existed
    # have none.
    add_application_form(application, source_form, {"animals": {"used": True}})
    dependent = add_application_form(application, dependent_form, {})

    response = client.put(
        f"/alpha/applications/{application.application_id}/forms/{source_form.form_id}",
        json={"application_response": {"animals": {"used": True}}},
        headers={"X-SGG-Token": token},
    )

    assert response.status_code == 200
    db_session.refresh(dependent)
    assert dependent.application_response == {"animals_used": True}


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


def test_required_prefilled_field_names_source_form(
    client, enable_factory_create, seed_form_registry, db_session, create_test_form
):
    _user, application, token = create_user_in_app(
        db_session, privileges=[Privilege.VIEW_APPLICATION]
    )
    source_form = create_test_form(form_name="Source Form")
    source_form.common_mapping = {"root": {"signer": {"title": {"$get": "title"}}}}
    signer_schema = {
        "type": "object",
        "required": ["name", "title"],
        "properties": {"name": {"type": "string"}, "title": {"type": "string"}},
    }
    dependent_form = create_test_form(
        form_name="Dependent Form",
        form_json_schema={
            "type": "object",
            "required": ["signer"],
            "properties": {"signer": signer_schema},
        },
        form_rule_schema={
            "signer": {
                "title": {
                    "gg_pre_population": {
                        "rule": "prefill",
                        "expression": {"$get": "common.signer.title"},
                    }
                }
            }
        },
    )
    dependent_form.prefill_sources = [source_form.form_id]

    add_application_form(application, source_form, {})
    dependent = add_application_form(application, dependent_form, {"signer": {}})

    response = client.get(
        f"/alpha/applications/{application.application_id}/application_form/{dependent.application_form_id}",
        headers={"X-SGG-Token": token},
    )

    assert response.status_code == 200
    warnings = {w["field"]: w["message"] for w in response.json["warnings"]}
    assert warnings == {
        "$.signer.name": "'name' is a required property",
        "$.signer.title": "'title' is a required property. Enter it in the Source Form.",
    }


def test_required_prefilled_field_names_form_that_maps_it(
    client, enable_factory_create, seed_form_registry, db_session, create_test_form
):
    _user, application, token = create_user_in_app(
        db_session, privileges=[Privilege.VIEW_APPLICATION]
    )
    cover_sheet = create_test_form(form_name="Cover Sheet")
    cover_sheet.common_mapping = {"root": {"application": {"type": {"$get": "type"}}}}
    research_form = create_test_form(form_name="Research Form")
    research_form.common_mapping = {"root": {"research": {"$get": "research"}}}
    dependent_form = create_test_form(
        form_name="Dependent Form",
        form_json_schema={
            "type": "object",
            "required": ["application_type", "animals_used"],
            "properties": {
                "application_type": {"type": "string"},
                "animals_used": {"type": "boolean"},
            },
        },
        form_rule_schema={
            "application_type": {
                "gg_pre_population": {
                    "rule": "prefill",
                    "expression": {"$get": "common.application.type"},
                }
            },
            "animals_used": {
                "gg_pre_population": {
                    "rule": "prefill",
                    "expression": {"$get": "common.research.animals_used"},
                }
            },
        },
    )
    dependent_form.prefill_sources = [cover_sheet.form_id, research_form.form_id]

    add_application_form(application, cover_sheet, {})
    add_application_form(application, research_form, {})
    dependent = add_application_form(application, dependent_form, {})

    response = client.get(
        f"/alpha/applications/{application.application_id}/application_form/{dependent.application_form_id}",
        headers={"X-SGG-Token": token},
    )

    assert response.status_code == 200
    warnings = {w["field"]: w["message"] for w in response.json["warnings"]}
    assert warnings == {
        "$.application_type": "'application_type' is a required property. Enter it in the Cover Sheet.",
        "$.animals_used": "'animals_used' is a required property. Enter it in the Research Form.",
    }


@pytest.mark.parametrize(
    "dependent_answers,expected",
    [
        pytest.param(
            {"signer": {"name": {"first_name": "Ann"}}, "locked": True},
            "'last_name' is a required property. Enter it in the Source Form.",
            id="field inside a prefilled object",
        ),
        pytest.param(
            {"signer": {"name": {"first_name": "Ann"}}, "locked": False},
            "'last_name' is a required property",
            id="when condition is false",
        ),
    ],
)
def test_required_field_inside_prefilled_object(
    client,
    enable_factory_create,
    seed_form_registry,
    db_session,
    create_test_form,
    dependent_answers,
    expected,
):
    _user, application, token = create_user_in_app(
        db_session, privileges=[Privilege.VIEW_APPLICATION]
    )
    source_form = create_test_form(form_name="Source Form")
    source_form.common_mapping = {"root": {"signer": {"name": {"$get": "rep.name"}}}}
    name_schema = {
        "type": "object",
        "required": ["first_name", "last_name"],
        "properties": {"first_name": {"type": "string"}, "last_name": {"type": "string"}},
    }
    dependent_form = create_test_form(
        form_name="Dependent Form",
        form_json_schema={
            "type": "object",
            "properties": {
                "locked": {"type": "boolean"},
                "signer": {"type": "object", "properties": {"name": name_schema}},
            },
        },
        form_rule_schema={
            "signer": {
                "name": {
                    "gg_pre_population": {
                        "rule": "prefill",
                        "expression": {"$get": "common.signer.name"},
                        "when": {"$get": "locked"},
                    }
                }
            }
        },
    )
    dependent_form.prefill_sources = [source_form.form_id]

    add_application_form(application, source_form, {"rep": {"name": {"first_name": "Ann"}}})
    dependent = add_application_form(application, dependent_form, dependent_answers)

    response = client.get(
        f"/alpha/applications/{application.application_id}/application_form/{dependent.application_form_id}",
        headers={"X-SGG-Token": token},
    )

    assert response.status_code == 200
    warnings = {w["field"]: w["message"] for w in response.json["warnings"]}
    assert warnings == {"$.signer.name.last_name": expected}
