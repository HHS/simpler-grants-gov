"""The generated SF-424B (R&R) assurances' XML mapping against RRSF424_SF424B-V1.1.xsd.

It has no hand-written twin, so this is the form's only XML record.
"""

from ..harness.form_diff import FormDiff

DIFF = FormDiff(
    module="sf424b_r_r_generated",
    unmapped_fields={
        "cover_sheet_has_org_name": (
            "A hidden flag that the API sets to make the title and organization read-only. It "
            "isn't an answer, so the XML doesn't submit it."
        ),
    },
)
