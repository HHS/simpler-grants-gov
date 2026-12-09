"""Production entry-point tests without AWS or Terraform access."""

import importlib.util
from pathlib import Path
import sys
import unittest
from unittest.mock import patch


spec = importlib.util.spec_from_file_location(
    "prepare_prod", Path(__file__).resolve().parents[1] / "prepare_prod.py"
)
production = importlib.util.module_from_spec(spec)
with patch.object(
    sys, "path", [str(Path(__file__).resolve().parents[1]), *sys.path]
):
    spec.loader.exec_module(production)


class ProductionEntryPointTests(unittest.TestCase):
    def test_uses_the_metrics_window_for_production_preparation(self):
        self.assertIn("--since 2026-09-01", production.shared.COMMAND[2])
        self.assertIn("scoped check complete since 2026-09-01", production.shared.SUCCESS)
        self.assertIn(
            "keep DOCUMENT_HISTORY_INDEX_ENABLED disabled",
            production.shared.COMPLETION_MESSAGE,
        )

    def test_registers_handlers_before_running_preparation(self):
        order = []
        with (
            patch.object(
                production.shared,
                "install_interruption_handlers",
                side_effect=lambda: order.append("handlers"),
            ),
            patch.object(
                production.shared,
                "prepare",
                side_effect=lambda: order.append("prepare"),
            ),
        ):
            production.main()
        self.assertEqual(order, ["handlers", "prepare"])


if __name__ == "__main__":
    unittest.main()
