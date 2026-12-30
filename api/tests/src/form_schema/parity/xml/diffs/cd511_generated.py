"""The generated CD511 Form's XML mapping against CD511-V1.1.xsd.

The hand-written twin, cd511, isn't in the XML parity suite.
"""

from ..harness.form_diff import FormDiff

DIFF = FormDiff(
    module="cd511_generated",
    unmapped_fields={
        "cover_sheet_has_org_name": (
            "A hidden flag that the API sets to make the answers that the form copies from the "
            "cover sheet read-only. It isn't an answer, so the XML doesn't submit it."
        ),
    },
)
