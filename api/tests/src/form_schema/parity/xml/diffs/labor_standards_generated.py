"""The generated Assurances as to Labor Standards' XML mapping against NEH_Labor_Standards-V1.0.xsd.

It has no hand-written twin, so this is the form's only XML record.
"""

from ..harness.form_diff import FormDiff

DIFF = FormDiff(
    module="labor_standards_generated",
    unmapped_fields={
        "cover_sheet_has_org_name": (
            "A hidden flag that the API sets to make the answers that the form copies from the "
            "cover sheet read-only. It isn't an answer, so the XML doesn't submit it."
        ),
    },
)
