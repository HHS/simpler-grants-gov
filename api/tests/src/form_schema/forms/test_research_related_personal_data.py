import pytest

from src.form_schema.jsonschema_validator import validate_json_schema_for_form

NAME = {"first_name": "Avery", "last_name": "Example"}


def test_only_director_name_required(rr_personal_data_generated_v1_2):
    assert (
        validate_json_schema_for_form(
            {"project_director": {"name": NAME}}, rr_personal_data_generated_v1_2
        )
        == []
    )
    assert validate_json_schema_for_form({}, rr_personal_data_generated_v1_2)


@pytest.mark.parametrize(
    ("field", "values", "valid"),
    [
        ("race", ["Asian", "White"], True),
        ("race", ["Do Not Wish to Provide"], True),
        ("race", ["Asian", "Do Not Wish to Provide"], False),
        ("race", ["Asian", "Asian"], False),
        ("disability_status", ["None"], True),
        ("disability_status", ["None", "Other"], False),
        ("disability_status", ["Hearing", "Hearing"], False),
        ("disability_status", ["Hearing", "Visual"], True),
        ("disability_status", ["Other", "Do Not Wish to Provide"], False),
    ],
)
def test_choices_follow_each_person(field, values, valid, rr_personal_data_generated_v1_2):
    answers = {
        "project_director": {"name": NAME},
        "co_project_directors": [{"name": NAME, field: values}],
    }
    assert (validate_json_schema_for_form(answers, rr_personal_data_generated_v1_2) == []) is valid


@pytest.mark.parametrize(("count", "valid"), [(4, True), (5, False)])
def test_co_director_limit(count, valid, rr_personal_data_generated_v1_2):
    answers = {"project_director": {"name": NAME}, "co_project_directors": [{"name": NAME}] * count}
    assert (validate_json_schema_for_form(answers, rr_personal_data_generated_v1_2) == []) is valid


@pytest.mark.parametrize(
    ("field", "limit"),
    [("prefix", 10), ("first_name", 35), ("middle_name", 25), ("last_name", 60), ("suffix", 10)],
)
def test_name_length(field, limit, rr_personal_data_generated_v1_2):
    name = {**NAME, field: ""}
    data = {"project_director": {"name": name}}
    errors = validate_json_schema_for_form(data, rr_personal_data_generated_v1_2)
    assert [(e.type, e.field) for e in errors] == [
        ("minLength", f"$.project_director.name.{field}")
    ]
    name[field] = "A" * limit
    assert validate_json_schema_for_form(data, rr_personal_data_generated_v1_2) == []
    name[field] += "A"
    errors = validate_json_schema_for_form(data, rr_personal_data_generated_v1_2)
    assert [(e.type, e.field) for e in errors] == [
        ("maxLength", f"$.project_director.name.{field}")
    ]


@pytest.mark.parametrize(
    "field", ["gender", "ethnicity", "citizenship", "race", "disability_status"]
)
def test_invalid_demographic_choice(field, rr_personal_data_generated_v1_2):
    value = ["Invalid"] if field in ("race", "disability_status") else "Invalid"
    errors = validate_json_schema_for_form(
        {"project_director": {"name": NAME, field: value}}, rr_personal_data_generated_v1_2
    )
    assert [error.type for error in errors] == ["enum"]


def test_co_director_requires_name(rr_personal_data_generated_v1_2):
    data = {"project_director": {"name": NAME}, "co_project_directors": [{"gender": "Female"}]}
    errors = validate_json_schema_for_form(data, rr_personal_data_generated_v1_2)
    assert [(e.type, e.field) for e in errors] == [("required", "$.co_project_directors[0].name")]


@pytest.mark.parametrize(
    ("field", "choices"),
    [
        (
            "race",
            [
                "American Indian or Alaska Native",
                "Asian",
                "Black or African American",
                "Native Hawaiian or Other Pacific Islander",
                "White",
            ],
        ),
        ("disability_status", ["Hearing", "Visual", "Mobility/Orthopedic Impairment", "Other"]),
    ],
)
def test_choice_limit_per_person(field, choices, rr_personal_data_generated_v1_2):
    person = {"name": NAME, field: choices}
    data = {"project_director": person, "co_project_directors": [person] * 4}
    assert validate_json_schema_for_form(data, rr_personal_data_generated_v1_2) == []

    # Every additional real option is exclusive. Repeat one to exercise the limit independently.
    data["co_project_directors"][2] = {**person, field: [*choices, choices[0]]}
    errors = validate_json_schema_for_form(data, rr_personal_data_generated_v1_2)
    assert {(e.type, e.field) for e in errors} == {
        ("maxItems", f"$.co_project_directors[2].{field}"),
        ("uniqueItems", f"$.co_project_directors[2].{field}"),
    }


@pytest.mark.parametrize(
    ("field", "choice", "exclusive"),
    [
        ("race", "Asian", "Do Not Wish to Provide"),
        ("disability_status", "Hearing", "None"),
        ("disability_status", "None", "Do Not Wish to Provide"),
        ("disability_status", "Visual", "Do Not Wish to Provide"),
    ],
)
def test_conflict_and_correction(field, choice, exclusive, rr_personal_data_generated_v1_2):
    person = {"name": NAME, field: [choice, exclusive]}
    answers = {"project_director": person}
    errors = validate_json_schema_for_form(answers, rr_personal_data_generated_v1_2)
    assert [(e.type, e.field) for e in errors] == [("maxItems", f"$.project_director.{field}")]
    assert choice not in errors[0].message
    person[field] = [exclusive]
    assert validate_json_schema_for_form(answers, rr_personal_data_generated_v1_2) == []


@pytest.mark.parametrize("missing", ["first_name", "last_name"])
def test_each_co_director_needs_both_names(missing, rr_personal_data_generated_v1_2):
    partial = {key: value for key, value in NAME.items() if key != missing}
    data = {
        "project_director": {"name": NAME},
        "co_project_directors": [{"name": NAME}, {"name": partial}],
    }
    errors = validate_json_schema_for_form(data, rr_personal_data_generated_v1_2)
    assert [(e.type, e.field) for e in errors] == [
        ("required", f"$.co_project_directors[1].name.{missing}")
    ]
