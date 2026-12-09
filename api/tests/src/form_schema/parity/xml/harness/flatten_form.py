"""Flatten a form's XML mapping, its JSON Schema and the Grants.gov XSD it targets into one
`FlatForm`, which every XML check reads."""

import dataclasses
import importlib
from typing import Any

from ...json_schema.harness import flatten_schema
from ...json_schema.harness.flatten_schema import FormInput
from ...paths import Path, join
from . import flatten_transform, flatten_xml_mapping, flatten_xsd
from .form_diff import FormDiff


@dataclasses.dataclass(frozen=True)
class FlatForm:
    """A form's XML mapping, JSON Schema fields and XSD elements, flattened to paths."""

    diff: FormDiff

    #: Element path -> the form field it's filled from, or None if it takes no value.
    targets: dict[Path, str | None]

    #: Rule key -> why the checks can't read it. See `FormDiff.unchecked_rules`.
    unchecked_rules: dict[str, str]

    #: Every element and attribute the XSD declares.
    xsd_elements: dict[Path, flatten_xsd.Element]

    #: Elements built from uploaded files rather than from the mapping.
    attachments: frozenset[str]

    #: The form's fields, from `flatten_schema.inputs()`, without its lists.
    fields: dict[Path, FormInput]

    #: Element path -> the `value_transform` types its rule declares.
    transformed: dict[Path, frozenset[str]]

    #: Form fields the mapping reads besides those in `targets`, like an element's second
    #: field in the other branch of a `when`.
    also_read: frozenset[str] = frozenset()

    @property
    def sources(self) -> set[str]:
        """Every form field a mapping rule reads."""
        return {source for source in self.targets.values() if source} | self.also_read

    @property
    def field_paths(self) -> frozenset[str]:
        """Every form field, as a dotted path."""
        return frozenset(join(path) for path in self.fields)


# =============================================================================
# PUBLIC FUNCTIONS
# =============================================================================


def load(diff: FormDiff) -> FlatForm:
    """Import the form `diff.module` names and flatten it."""
    module = importlib.import_module(f"src.form_schema.forms.{diff.module}")
    return flatten(diff, module.FORM_XML_TRANSFORM_RULES, module.FORM_JSON_SCHEMA)


def flatten(diff: FormDiff, mapping: dict[str, Any], json_schema: dict[str, Any]) -> FlatForm:
    """Flatten a form's XML mapping, its JSON Schema and the XSD the mapping targets.

    The mapping is read in whichever format it's in: XML transform rules, or a mapping
    shaped like the XML. A form with unchecked rules gets no `fields`, since the checks that
    read them are skipped. Lists are left out of `fields`, since a mapping reads a list's
    items, not the list itself.
    """
    reader = (
        flatten_xml_mapping if flatten_xml_mapping.is_xml_mapping(mapping) else flatten_transform
    )
    targets, unchecked = reader.read(mapping)
    return FlatForm(
        diff=diff,
        targets=targets,
        unchecked_rules=unchecked,
        xsd_elements=flatten_xsd.elements(reader.xsd_of(mapping), reader.root_of(mapping)),
        attachments=reader.attachment_elements(mapping),
        fields={} if unchecked else _without_lists(flatten_schema.inputs(json_schema)),
        transformed=reader.transformed(mapping),
        also_read=reader.also_read(mapping),
    )


# =============================================================================
# HELPER FUNCTIONS
# =============================================================================


def _without_lists(fields: dict[Path, FormInput]) -> dict[Path, FormInput]:
    """Return `fields` without the lists `flatten_schema.inputs()` keeps beside their items."""
    return {path: field for path, field in fields.items() if field.rules.get("type") != "array"}
