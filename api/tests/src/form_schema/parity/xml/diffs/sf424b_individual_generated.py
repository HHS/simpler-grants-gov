"""The generated SF-424B Individual assurances' XML mapping against Individual_SF424B-V1.1.xsd.

It has no hand-written twin, so this is the form's only XML record.
"""

from ..harness.form_diff import FormDiff

DIFF = FormDiff(
    module="sf424b_individual_generated",
    unmapped_fields={
        "cover_sheet_has_org_name": (
            "A hidden flag that the API sets to make the title and organization read-only. It "
            "isn't an answer, so the XML doesn't submit it."
        ),
    },
)
