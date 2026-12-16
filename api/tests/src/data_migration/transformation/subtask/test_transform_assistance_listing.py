import pytest
from sqlalchemy import select

import src.data_migration.transformation.transform_constants as transform_constants
import tests.src.db.models.factories as f
from src.data_migration.transformation.subtask.transform_assistance_listing import (
    TransformAssistanceListing,
)
from src.db.models.competition_models import Competition
from src.db.models.opportunity_models import Opportunity, OpportunityAssistanceListing
from tests.src.data_migration.transformation.conftest import (
    BaseTransformTestClass,
    setup_cfda,
    setup_competition,
    validate_assistance_listing,
)


class TestTransformAssistanceListing(BaseTransformTestClass):
    @pytest.fixture
    def transform_assistance_listing(self, transform_oracle_data_task):
        return TransformAssistanceListing(transform_oracle_data_task)

    def test_process_opportunity_assistance_listings(
        self, db_session, transform_assistance_listing
    ):
        opportunity1 = f.OpportunityFactory.create(opportunity_assistance_listings=[])
        cfda_insert1 = setup_cfda(create_existing=False, opportunity=opportunity1)
        cfda_insert2 = setup_cfda(create_existing=False, opportunity=opportunity1)
        cfda_update1 = setup_cfda(create_existing=True, opportunity=opportunity1)
        cfda_delete1 = setup_cfda(create_existing=True, is_delete=True, opportunity=opportunity1)
        cfda_update_already_processed1 = setup_cfda(
            create_existing=True, is_already_processed=True, opportunity=opportunity1
        )

        opportunity2 = f.OpportunityFactory.create(opportunity_assistance_listings=[])
        cfda_insert3 = setup_cfda(create_existing=False, opportunity=opportunity2)
        cfda_update_already_processed2 = setup_cfda(
            create_existing=True, is_already_processed=True, opportunity=opportunity2
        )
        cfda_delete_already_processed1 = setup_cfda(
            create_existing=False,
            is_already_processed=True,
            is_delete=True,
            opportunity=opportunity2,
        )
        cfda_delete2 = setup_cfda(create_existing=True, is_delete=True, opportunity=opportunity2)

        opportunity3 = f.OpportunityFactory.create(opportunity_assistance_listings=[])
        cfda_update2 = setup_cfda(create_existing=True, opportunity=opportunity3)
        cfda_delete_but_current_missing = setup_cfda(
            create_existing=False, is_delete=True, opportunity=opportunity3
        )

        cfda_insert_without_opportunity = setup_cfda(
            create_existing=False, source_values={"opportunity_id": 12345678}, opportunity=None
        )
        cfda_delete_without_opportunity = setup_cfda(
            create_existing=False, source_values={"opportunity_id": 34567890}, opportunity=None
        )

        transform_assistance_listing.run_subtask()

        validate_assistance_listing(db_session, cfda_insert1)
        validate_assistance_listing(db_session, cfda_insert2)
        validate_assistance_listing(db_session, cfda_insert3)
        validate_assistance_listing(db_session, cfda_update1)
        validate_assistance_listing(db_session, cfda_update2)
        validate_assistance_listing(db_session, cfda_delete1, expect_in_db=False)
        validate_assistance_listing(db_session, cfda_delete2, expect_in_db=False)

        # Records that won't have been fetched
        validate_assistance_listing(
            db_session,
            cfda_update_already_processed1,
            expect_in_db=True,
            expect_values_to_match=False,
        )
        validate_assistance_listing(
            db_session,
            cfda_update_already_processed2,
            expect_in_db=True,
            expect_values_to_match=False,
        )
        validate_assistance_listing(db_session, cfda_delete_already_processed1, expect_in_db=False)

        validate_assistance_listing(db_session, cfda_delete_but_current_missing, expect_in_db=False)

        validate_assistance_listing(db_session, cfda_insert_without_opportunity, expect_in_db=False)
        validate_assistance_listing(db_session, cfda_delete_without_opportunity, expect_in_db=False)

        metrics = transform_assistance_listing.metrics
        assert metrics[transform_constants.Metrics.TOTAL_RECORDS_PROCESSED] == 10
        assert metrics[transform_constants.Metrics.TOTAL_RECORDS_DELETED] == 2
        assert metrics[transform_constants.Metrics.TOTAL_RECORDS_INSERTED] == 3
        assert metrics[transform_constants.Metrics.TOTAL_RECORDS_UPDATED] == 2
        assert metrics[transform_constants.Metrics.TOTAL_RECORDS_ORPHANED] == 2
        assert metrics[transform_constants.Metrics.TOTAL_DELETE_ORPHANS_SKIPPED] == 1

        # Rerunning finds nothing - no metrics update
        db_session.commit()  # commit to end any existing transactions as run_subtask starts a new one
        transform_assistance_listing.run_subtask()
        assert metrics[transform_constants.Metrics.TOTAL_RECORDS_PROCESSED] == 10
        assert metrics[transform_constants.Metrics.TOTAL_RECORDS_DELETED] == 2
        assert metrics[transform_constants.Metrics.TOTAL_RECORDS_INSERTED] == 3
        assert metrics[transform_constants.Metrics.TOTAL_RECORDS_UPDATED] == 2
        assert metrics[transform_constants.Metrics.TOTAL_RECORDS_ORPHANED] == 2
        assert metrics[transform_constants.Metrics.TOTAL_DELETE_ORPHANS_SKIPPED] == 1

    def test_process_assistance_listing_orphaned_record(
        self, db_session, transform_assistance_listing
    ):
        cfda_insert_without_opportunity = setup_cfda(
            create_existing=False, source_values={"opportunity_id": 987654321}, opportunity=None
        )

        # Verify it gets marked as transformed
        assert cfda_insert_without_opportunity.transformed_at is None
        transform_assistance_listing.process_assistance_listing(
            cfda_insert_without_opportunity, None, None
        )
        assert cfda_insert_without_opportunity.transformed_at is not None
        assert cfda_insert_without_opportunity.transformation_notes == "orphaned_cfda"
        assert (
            transform_assistance_listing.metrics[transform_constants.Metrics.TOTAL_RECORDS_ORPHANED]
            == 1
        )

        # Verify nothing actually gets created
        opportunity = (
            db_session.query(Opportunity)
            .filter(
                Opportunity.legacy_opportunity_id == cfda_insert_without_opportunity.opportunity_id
            )
            .one_or_none()
        )
        assert opportunity is None
        assistance_listing = (
            db_session.query(OpportunityAssistanceListing)
            .filter(
                OpportunityAssistanceListing.legacy_opportunity_assistance_listing_id
                == cfda_insert_without_opportunity.opp_cfda_id
            )
            .one_or_none()
        )
        assert assistance_listing is None

    def test_process_assistance_listing_delete_but_current_missing(
        self, db_session, transform_assistance_listing
    ):
        opportunity = f.OpportunityFactory.create(opportunity_assistance_listings=[])
        delete_but_current_missing = setup_cfda(
            create_existing=False, is_delete=True, opportunity=opportunity
        )
        transform_assistance_listing.process_assistance_listing(
            delete_but_current_missing, None, opportunity
        )

        validate_assistance_listing(db_session, delete_but_current_missing, expect_in_db=False)
        assert delete_but_current_missing.transformed_at is not None
        assert delete_but_current_missing.transformation_notes == "orphaned_delete_record"

    def test_process_empty_assistance_listings(self, db_session, transform_assistance_listing):
        """Test that assistance listings with empty required fields are skipped"""
        # Create opportunities with empty assistance listings
        opportunity1 = f.OpportunityFactory.create(opportunity_assistance_listings=[])

        # Empty program title
        empty_program_title = setup_cfda(
            create_existing=False,
            opportunity=opportunity1,
            source_values={"programtitle": "", "cfdanumber": "12.345"},
        )

        # Empty assistance listing number
        empty_listing_number = setup_cfda(
            create_existing=False,
            opportunity=opportunity1,
            source_values={"programtitle": "Test Program", "cfdanumber": ""},
        )

        # Both empty
        both_empty = setup_cfda(
            create_existing=False,
            opportunity=opportunity1,
            source_values={"programtitle": "", "cfdanumber": ""},
        )

        # Control - valid record
        valid_record = setup_cfda(
            create_existing=False,
            opportunity=opportunity1,
            source_values={"programtitle": "Valid Program", "cfdanumber": "67.890"},
        )

        transform_assistance_listing.run_subtask()

        # Verify empty records were skipped and marked appropriately
        for record in [empty_program_title, empty_listing_number, both_empty]:
            assert record.transformed_at is not None
            assert record.transformation_notes == "empty_assistance_listing"

            # Verify no record was created in the target table
            assistance_listing = (
                db_session.query(OpportunityAssistanceListing)
                .filter(
                    OpportunityAssistanceListing.legacy_opportunity_assistance_listing_id
                    == record.opp_cfda_id
                )
                .one_or_none()
            )
            assert assistance_listing is None

        # Verify valid record was processed
        validate_assistance_listing(db_session, valid_record)

        # Verify metrics
        metrics = transform_assistance_listing.metrics
        assert metrics[transform_constants.Metrics.TOTAL_RECORDS_PROCESSED] == 4
        assert metrics[transform_constants.Metrics.TOTAL_RECORDS_SKIPPED] == 3
        assert metrics[transform_constants.Metrics.TOTAL_RECORDS_INSERTED] == 1

    def test_process_empty_assistance_listing_update(
        self, db_session, transform_assistance_listing
    ):
        """Test that empty assistance listings are skipped even for updates"""
        opportunity = f.OpportunityFactory.create(opportunity_assistance_listings=[])
        # Create a record that exists but will be updated with empty values
        empty_update = setup_cfda(
            create_existing=True,
            opportunity=opportunity,
            source_values={"programtitle": "", "cfdanumber": ""},
        )

        transform_assistance_listing.run_subtask()

        # Verify record was marked as processed but not updated
        assert empty_update.transformed_at is not None
        assert empty_update.transformation_notes == "empty_assistance_listing"

        # Verify original record in target table remains unchanged
        assistance_listing = (
            db_session.query(OpportunityAssistanceListing)
            .filter(
                OpportunityAssistanceListing.legacy_opportunity_assistance_listing_id
                == empty_update.opp_cfda_id
            )
            .one()
        )
        assert assistance_listing is not None
        # Verify the values weren't updated to empty
        assert assistance_listing.program_title != ""
        assert assistance_listing.assistance_listing_number != ""

        # Verify metrics
        metrics = transform_assistance_listing.metrics
        assert metrics[transform_constants.Metrics.TOTAL_RECORDS_PROCESSED] == 1
        assert metrics[transform_constants.Metrics.TOTAL_RECORDS_SKIPPED] == 1

    @pytest.mark.parametrize(
        "create_existing,source_title,expected_title",
        [
            (False, "LOINC\ufffd\ufffd Program", "LOINC Program"),
            (True, "Networking2Save\ufffd\ufffd\ufffd", "Networking2Save"),
            (False, "\ufffd\ufffd\ufffd", None),
        ],
    )
    def test_process_assistance_listing_removes_replacement_characters(
        self,
        db_session,
        transform_assistance_listing,
        create_existing,
        source_title,
        expected_title,
    ):
        """Replacement characters in legacy program titles are not carried over"""
        opportunity = f.OpportunityFactory.create(opportunity_assistance_listings=[])
        source_cfda = setup_cfda(
            create_existing=create_existing,
            opportunity=opportunity,
            source_values={"programtitle": source_title, "cfdanumber": "93.346"},
        )

        transform_assistance_listing.run_subtask()

        assistance_listing = db_session.execute(
            select(OpportunityAssistanceListing).where(
                OpportunityAssistanceListing.legacy_opportunity_assistance_listing_id
                == source_cfda.opp_cfda_id
            )
        ).scalar_one()
        assert assistance_listing.program_title == expected_title
        assert source_cfda.transformed_at is not None

    def test_delete_assistance_listing_with_competition_reference_also_being_deleted(
        self, db_session, transform_assistance_listing
    ):
        """Test that when deleting an assistance listing referenced by a competition that is also being deleted,
        the competition reference is nullified"""
        # Create an opportunity with an assistance listing
        opportunity = f.OpportunityFactory.create(opportunity_assistance_listings=[])
        cfda_to_delete = setup_cfda(create_existing=True, opportunity=opportunity)

        # Get the created assistance listing
        assistance_listing = db_session.execute(
            select(OpportunityAssistanceListing).where(
                OpportunityAssistanceListing.legacy_opportunity_assistance_listing_id
                == cfda_to_delete.opp_cfda_id
            )
        ).scalar_one()

        # Create a competition that references this assistance listing
        staging_competition = setup_competition(
            db_session,
            create_existing=True,
            opportunity=opportunity,
            legacy_opportunity_assistance_listing_id=cfda_to_delete.opp_cfda_id,
            is_delete=True,  # This competition is also being deleted
            is_already_processed=True,  # Mark as processed to avoid interfering with other tests
        )

        # Get the created competition and set the assistance listing reference
        competition = db_session.execute(
            select(Competition).where(
                Competition.legacy_competition_id == staging_competition.comp_id
            )
        ).scalar_one()
        competition.opportunity_assistance_listing_id = (
            assistance_listing.opportunity_assistance_listing_id
        )
        db_session.commit()

        # Verify it references the assistance listing
        assert (
            competition.opportunity_assistance_listing_id
            == assistance_listing.opportunity_assistance_listing_id
        )

        # Mark the assistance listing for deletion
        cfda_to_delete.is_deleted = True
        cfda_to_delete.transformed_at = None
        db_session.commit()

        # Run the transformation
        transform_assistance_listing.run_subtask()

        # Verify the assistance listing was deleted
        validate_assistance_listing(db_session, cfda_to_delete, expect_in_db=False)

        # Verify the competition's reference was nullified
        competition_after = db_session.execute(
            select(Competition).where(
                Competition.legacy_competition_id == staging_competition.comp_id
            )
        ).scalar_one()
        assert competition_after.opportunity_assistance_listing_id is None

    def test_delete_assistance_listing_with_competition_reference_not_being_deleted(
        self, db_session, transform_assistance_listing, caplog
    ):
        """Test that when deleting an assistance listing referenced by a competition that is NOT being deleted,
        the competition reference is still nullified but an error is logged"""
        # Create an opportunity with an assistance listing
        opportunity = f.OpportunityFactory.create(opportunity_assistance_listings=[])
        cfda_to_delete = setup_cfda(create_existing=True, opportunity=opportunity)

        # Get the created assistance listing
        assistance_listing = db_session.execute(
            select(OpportunityAssistanceListing).where(
                OpportunityAssistanceListing.legacy_opportunity_assistance_listing_id
                == cfda_to_delete.opp_cfda_id
            )
        ).scalar_one()

        # Create a competition that references this assistance listing
        staging_competition = setup_competition(
            db_session,
            create_existing=True,
            opportunity=opportunity,
            legacy_opportunity_assistance_listing_id=cfda_to_delete.opp_cfda_id,
            is_delete=False,  # This competition is NOT being deleted
            is_already_processed=True,  # Mark as processed to avoid interfering with other tests
        )

        # Get the created competition and set the assistance listing reference
        competition = db_session.execute(
            select(Competition).where(
                Competition.legacy_competition_id == staging_competition.comp_id
            )
        ).scalar_one()
        competition.opportunity_assistance_listing_id = (
            assistance_listing.opportunity_assistance_listing_id
        )
        db_session.commit()

        # Verify it references the assistance listing
        assert (
            competition.opportunity_assistance_listing_id
            == assistance_listing.opportunity_assistance_listing_id
        )

        # Mark the assistance listing for deletion
        cfda_to_delete.is_deleted = True
        cfda_to_delete.transformed_at = None
        db_session.commit()

        # Run the transformation
        with caplog.at_level("ERROR"):
            transform_assistance_listing.run_subtask()

        # Verify an error was logged
        assert any(
            "Nullifying assistance listing reference on competition that is NOT being deleted"
            in record.message
            for record in caplog.records
        )

        # Verify the assistance listing was deleted
        validate_assistance_listing(db_session, cfda_to_delete, expect_in_db=False)

        # Verify the competition's reference was nullified despite the error
        competition_after = db_session.execute(
            select(Competition).where(
                Competition.legacy_competition_id == staging_competition.comp_id
            )
        ).scalar_one()
        assert competition_after.opportunity_assistance_listing_id is None

    def test_delete_assistance_listing_without_competition_references(
        self, db_session, transform_assistance_listing
    ):
        """Test that deleting an assistance listing without any competition references works normally"""
        # Create an opportunity with an assistance listing
        opportunity = f.OpportunityFactory.create(opportunity_assistance_listings=[])
        cfda_to_delete = setup_cfda(create_existing=True, opportunity=opportunity, is_delete=True)

        # Run the transformation
        transform_assistance_listing.run_subtask()

        # Verify the assistance listing was deleted
        validate_assistance_listing(db_session, cfda_to_delete, expect_in_db=False)
