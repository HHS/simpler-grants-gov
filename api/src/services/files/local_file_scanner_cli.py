from apiflask import APIBlueprint

from src.services.files.local_file_scanner import run_local_file_scanner

# CLI-only blueprint for the mock virus scanner, which runs in its own process
local_file_scanner_blueprint = APIBlueprint(
    "local_file_scanner", __name__, cli_group="local-file-scanner"
)


@local_file_scanner_blueprint.cli.command("run")
def run() -> None:
    """Run the mock virus scanner in the foreground."""
    run_local_file_scanner()
