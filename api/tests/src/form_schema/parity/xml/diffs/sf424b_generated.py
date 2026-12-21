"""The generated SF-424B assurances' XML mapping against SF424B-V1.1.xsd.

The hand-written twin, sf424b, isn't in the XML parity suite.
"""

from ..harness.form_diff import FormDiff

DIFF = FormDiff(
    module="sf424b_generated",
    unmapped_fields={
        "cover_sheet_has_org_name": (
            "A hidden flag that the API sets to make the title and organization read-only. It "
            "isn't an answer, so the XML doesn't submit it."
        ),
    },
)
