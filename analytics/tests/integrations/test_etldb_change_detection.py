"""Test change detection when re-syncing unchanged data to the etl database."""

from analytics.datasets.etl_dataset import EtlDataset, EtlEntityType
from analytics.integrations.etldb import main as etldb_main
from analytics.integrations.etldb.etldb import EtlChangeType, EtlDb
from analytics.integrations.etldb.issue_model import EtlIssueModel
from analytics.integrations.etldb.sprint_model import EtlSprintModel


class TestEtlChangeDetection:
    """Re-syncing identical data should not be reported as an update."""

    TEST_FILE_1 = "./tests/etldb_test_01.json"
    EFFECTIVE_DATE = "2024-11-18"

    @staticmethod
    def _sync_parents(db: EtlDb, dataset: EtlDataset) -> dict:
        """Sync parent entities and build the ghid map the same way sync_data does."""
        ghid_map: dict[EtlEntityType, dict] = {
            EtlEntityType.DELIVERABLE: {},
            EtlEntityType.EPIC: {},
            EtlEntityType.PROJECT: {},
            EtlEntityType.QUAD: {},
            EtlEntityType.SPRINT: {},
        }
        ghid_map[EtlEntityType.PROJECT] = etldb_main.sync_projects(db, dataset)
        ghid_map[EtlEntityType.QUAD] = etldb_main.sync_quads(db, dataset)
        ghid_map[EtlEntityType.DELIVERABLE] = etldb_main.sync_deliverables(
            db,
            dataset,
            ghid_map,
            None,
        )
        ghid_map[EtlEntityType.SPRINT] = etldb_main.sync_sprints(db, dataset, ghid_map)
        ghid_map[EtlEntityType.EPIC] = etldb_main.sync_epics(db, dataset, ghid_map)
        return ghid_map

    def test_identical_issue_resync_reports_no_change(self):
        """A second sync of unchanged issue data should report NONE, not UPDATE."""
        db = EtlDb(self.EFFECTIVE_DATE)
        dataset = EtlDataset.load_from_json_file(file_path=self.TEST_FILE_1)
        ghid_map = self._sync_parents(db, dataset)
        model = EtlIssueModel(db)

        # first sync converges the db to the dataset
        for ghid in dataset.get_issue_ghids():
            for _, row in dataset.get_issues(ghid).iterrows():
                model.sync_issue(row, ghid_map)

        # second sync of the same data should detect no changes;
        # skip issues that appear on more than one project board, because their
        # per-board rows can legitimately differ and overwrite each other
        checked = 0
        for ghid in dataset.get_issue_ghids():
            rows = dataset.get_issues(ghid)
            if len(rows) != 1:
                continue
            _, change_type = model.sync_issue(rows.iloc[0], ghid_map)
            assert change_type == EtlChangeType.NONE
            checked += 1
        assert checked > 0

    def test_identical_sprint_resync_reports_no_change(self):
        """A second sync of unchanged sprint data should report NONE, not UPDATE."""
        db = EtlDb(self.EFFECTIVE_DATE)
        dataset = EtlDataset.load_from_json_file(file_path=self.TEST_FILE_1)
        ghid_map = self._sync_parents(db, dataset)
        model = EtlSprintModel(db)

        checked = 0
        for ghid in dataset.get_sprint_ghids():
            sprint_df = dataset.get_sprint(ghid)
            model.sync_sprint(sprint_df, ghid_map)
            _, change_type = model.sync_sprint(sprint_df, ghid_map)
            assert change_type == EtlChangeType.NONE
            checked += 1
        assert checked > 0

    def test_changed_issue_is_still_detected(self):
        """A genuine change should still be reported as UPDATE."""
        db = EtlDb(self.EFFECTIVE_DATE)
        dataset = EtlDataset.load_from_json_file(file_path=self.TEST_FILE_1)
        ghid_map = self._sync_parents(db, dataset)
        model = EtlIssueModel(db)

        ghid = next(
            g for g in dataset.get_issue_ghids() if len(dataset.get_issues(g)) == 1
        )
        row = dataset.get_issue(ghid)
        model.sync_issue(row, ghid_map)

        changed_row = row.copy()
        changed_row["issue_title"] = "a changed title"
        _, change_type = model.sync_issue(changed_row, ghid_map)
        assert change_type == EtlChangeType.UPDATE

        # restore the original title to keep the test db in the same state
        _, change_type = model.sync_issue(row, ghid_map)
        assert change_type == EtlChangeType.UPDATE
