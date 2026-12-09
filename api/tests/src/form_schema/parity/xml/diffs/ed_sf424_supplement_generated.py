"""The generated ED SF424 Supplement's XML mapping against ED_SF424_Supplement_4_0-V4.0.xsd.

It has no hand-written twin, so this is the form's only XML record.
"""

from ..harness.form_diff import FormDiff

EMAIL = (
    "Intentional: EmailDataType in GlobalLibrary-V2.0.xsd needs at least one character. The "
    "form omits minLength because `format: email` already rejects an empty string, and two "
    "errors for one problem confuse applicants (see src/form_schema/shared/common_shared.py)."
)

DIFF = FormDiff(
    module="ed_sf424_supplement_generated",
    differing_rules={
        "ProjectDirector.Email/minLength": EMAIL,
        "ProjectDirector.AlternateEmail/minLength": EMAIL,
    },
)
