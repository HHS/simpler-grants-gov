"""The generated NIFA Supplemental Information's XML mapping against NIFA_Supplemental_Info_1_3-V1.3.xsd.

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
    unmapped_fields={
        "cover_sheet_has_applicant_type": (
            "A hidden flag that the API sets to make the type of applicant read-only when the "
            "cover sheet has it. It isn't an answer, so the XML doesn't submit it."
        ),
        "applicant.supplemental_types.[]": (
            "The mapping reads the list only in `$when` conditions: each checked type writes its "
            "own element as `Y: Yes`. The harness counts only fields that fill a value."
        ),
    },
)
