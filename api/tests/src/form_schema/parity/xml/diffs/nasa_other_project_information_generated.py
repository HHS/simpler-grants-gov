"""The generated NASA Other Project Information form has no handwritten twin."""

from ..harness.form_diff import FormDiff

_FTE_RANGE = (
    "The decimal string pattern uses one to five integer digits and up to two decimal digits, "
    "which enforces the XSD range of 0 through 99999.99. The XML runtime tests check both bounds."
)

DIFF = FormDiff(
    module="nasa_other_project_information_generated",
    unmapped_fields={
        "project_international_participation.roles.[]": (
            "The API parity reader skips conditions. Each selected role triggers a separate Yes "
            "element through a contains condition. The XML tests check all five roles."
        ),
    },
    differing_rules={
        f"NASACivilServicePersonnel.FYFTE{year}.FTE{year}/{keyword}": reason
        for year in range(1, 7)
        for keyword, reason in {
            "type": "The form stores exact decimal text and writes it as an XSD decimal.",
            "minimum": _FTE_RANGE,
            "maximum": _FTE_RANGE,
        }.items()
    },
)
