"""The generated NIFA Supplemental Information's XML mapping against NIFA_Supplemental_Info_1_2-V1.2.xsd.

It has no hand-written twin, so this is the form's only XML record.
"""

from ..harness.form_diff import FormDiff

DIFF = FormDiff(
    module="nifa_supplemental_information_generated",
    differing_rules={
        "ApplicantTypeCode/maxLength": (
            "the form offers a fixed list, and its longest answer has 82 characters"
        ),
        "AdditionalApplicantTypes/maxLength": (
            "the form offers a fixed list, and its longest answer has 91 characters"
        ),
    },
)
