"""The generated Key Contacts' XML mapping against Key_Contacts_2_0-V2.0.xsd."""

from ..harness.form_diff import FormDiff

DIFF = FormDiff(
    module="key_contacts_generated",
    unmapped_fields={
        "cover_sheet_has_org_name": (
            "A hidden flag that the API sets to make Applicant Organization Name read-only. It "
            "isn't an answer, so the XML doesn't submit it."
        ),
    },
    differing_rules={
        "RoleOnProject.ContactEmail/minLength": (
            "Intentional: the form omits minLength because `format: email` already rejects an "
            "empty string, and two errors for one problem confuse applicants (see "
            "src/form_schema/shared/common_shared.py)."
        ),
    },
)
