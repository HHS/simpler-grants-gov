"""Tests for the opportunity_assistance_listing.program_title cleanup run by the
2026_11_30_remove_replacement_characters_from_ migration.
"""

import pytest

from src.db.migrations.utils import remove_replacement_characters_from_program_titles_statement
from src.util.string_utils import remove_replacement_characters
from tests.src.db.models.factories import OpportunityAssistanceListingFactory


@pytest.mark.parametrize(
    "program_title",
    [
        "LOINC��",
        "Networking2Save���",
        "Women���s Health",
        "Before ��� after",
        "� leading and trailing �",
        "��",
    ],
)
def test_remove_replacement_characters_from_program_titles(
    db_session, enable_factory_create, program_title
):
    assistance_listing = OpportunityAssistanceListingFactory.create(
        program_title=program_title, timestamps_in_past=True
    )
    db_session.refresh(assistance_listing)
    original_updated_at = assistance_listing.updated_at

    db_session.execute(remove_replacement_characters_from_program_titles_statement())
    db_session.commit()
    db_session.refresh(assistance_listing)

    # The SQL cleanup matches the helper the transformation uses
    assert assistance_listing.program_title == remove_replacement_characters(program_title)
    assert assistance_listing.updated_at > original_updated_at


def test_remove_replacement_characters_from_program_titles_leaves_clean_titles(
    db_session, enable_factory_create
):
    assistance_listing = OpportunityAssistanceListingFactory.create(
        program_title="Already  correct LOINC®", timestamps_in_past=True
    )
    db_session.refresh(assistance_listing)
    original_updated_at = assistance_listing.updated_at

    db_session.execute(remove_replacement_characters_from_program_titles_statement())
    db_session.commit()
    db_session.refresh(assistance_listing)

    assert assistance_listing.program_title == "Already  correct LOINC®"
    assert assistance_listing.updated_at == original_updated_at
