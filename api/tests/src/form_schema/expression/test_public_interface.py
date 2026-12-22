"""Code outside the expression engine uses only its public interface."""

import ast
from pathlib import Path

import src.form_schema.expression as expression

API_DIR = Path(__file__).parents[4]
ENGINE_DIR = API_DIR / "src" / "form_schema" / "expression"
PACKAGE = "src.form_schema.expression"


def _engine_imports(path: Path) -> list[str]:
    """Return each import of the engine in ``path``, as ``module`` or ``module.name``."""
    text = path.read_text(encoding="utf-8-sig")
    if PACKAGE not in text:
        return []
    imports = []
    for node in ast.walk(ast.parse(text, filename=str(path))):
        if isinstance(node, ast.Import):
            imports += [alias.name for alias in node.names if alias.name.startswith(PACKAGE)]
        elif isinstance(node, ast.ImportFrom) and (node.module or "").startswith(PACKAGE):
            imports += [f"{node.module}.{alias.name}" for alias in node.names]
    return imports


def test_other_modules_import_only_public_names():
    public = {PACKAGE, *(f"{PACKAGE}.{name}" for name in expression.__all__)}
    internal = {
        f"{path.relative_to(API_DIR)}: {name}"
        for folder in ("src", "tests", "bin")
        for path in (API_DIR / folder).rglob("*.py")
        if ENGINE_DIR not in path.parents
        for name in _engine_imports(path)
        if name not in public
    }
    assert internal == set()
