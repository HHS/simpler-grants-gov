"""Validates whether a form's XML mapping produces XML that matches the Grants.gov XSD and
includes every answer, which includes:

- Mapping vs XSD: Does the mapping produce only elements the XSD declares, every required
  element, and each parent's children in the XSD's order?
- Mapping vs form schema: Does the mapping read every form field, and only fields the form
  has?
- Form schema vs XSD: Does each field only accept values its element allows?
- Recorded differences: Does the `FormDiff` list every rule the checks can't read, and
  does every difference it records still exist?
"""

import pytest

from tests.src.form_schema.parity.discrepancy import DiscrepancyKind
from tests.src.form_schema.parity.xml.diffs import (
    afri_project_type_generated,
    attachment_form,
    attachments_generated,
    budget_narrative_attachment,
    budget_narrative_generated,
    cd511_generated,
    ed_abstract_form_generated,
    ed_sf424_supplement_generated,
    epa_key_contacts,
    epa_key_contacts_generated,
    fra_f_30_generated,
    grants_gov_lobbying_generated,
    key_contacts,
    key_contacts_generated,
    labor_standards_generated,
    nasa_other_project_information_generated,
    nasa_pi_and_aor_generated,
    neh_institutional_profile_generated,
    neh_state_councils_cover_sheet_generated,
    nifa_supplemental_information_generated,
    nsf_cover_page_generated,
    nsf_deviation_authorization_generated,
    nsf_key_person_expanded_generated,
    nsf_suggested_reviewers_generated,
    other_narrative_attachment,
    other_narrative_generated,
    performance_sites_generated,
    phs_398_career_development_award_supplemental_form_generated,
    phs_398_research_plan_generated,
    phs_398_research_training_program_plan_generated,
    phs_assignment_request_generated,
    project_abstract,
    project_abstract_generated,
    project_abstract_summary_generated,
    project_narrative_attachment,
    project_narrative_generated,
    project_performance_site_location,
    research_and_related_other_project_information_generated,
    research_related_personal_data_generated,
    rr_key_person_expanded_generated,
    rr_key_person_generated,
    sbir_sttr_information_generated,
    sf424_generated,
    sf424_individual_generated,
    sf424_mandatory_generated,
    sf424_r_r_generated,
    sf424_r_r_multi_project_cover_generated,
    sf424_short_generated,
    sf424b_generated,
    sf424b_individual_generated,
    sf424b_mandatory_generated,
    sf424b_r_r_generated,
    sf424d_generated,
    sf424d_mandatory_generated,
)
from tests.src.form_schema.parity.xml.harness import flatten_form
from tests.src.form_schema.parity.xml.harness.compare import (
    form_schema_vs_xsd,
    mapping_vs_form_schema,
    mapping_vs_xsd,
    unchecked_rules,
)

DIFFS = [
    attachment_form.DIFF,
    attachments_generated.DIFF,
    key_contacts.DIFF,
    key_contacts_generated.DIFF,
    epa_key_contacts.DIFF,
    epa_key_contacts_generated.DIFF,
    project_performance_site_location.DIFF,
    performance_sites_generated.DIFF,
    project_abstract_summary_generated.DIFF,
    rr_key_person_generated.DIFF,
    rr_key_person_expanded_generated.DIFF,
    nsf_deviation_authorization_generated.DIFF,
    nsf_key_person_expanded_generated.DIFF,
    nsf_suggested_reviewers_generated.DIFF,
    project_narrative_attachment.DIFF,
    project_narrative_generated.DIFF,
    budget_narrative_attachment.DIFF,
    budget_narrative_generated.DIFF,
    other_narrative_attachment.DIFF,
    other_narrative_generated.DIFF,
    project_abstract.DIFF,
    project_abstract_generated.DIFF,
    ed_abstract_form_generated.DIFF,
    phs_398_research_plan_generated.DIFF,
    phs_398_career_development_award_supplemental_form_generated.DIFF,
    phs_398_research_training_program_plan_generated.DIFF,
    nasa_pi_and_aor_generated.DIFF,
    sf424_individual_generated.DIFF,
    sf424_short_generated.DIFF,
    sf424_mandatory_generated.DIFF,
    sf424_generated.DIFF,
    sf424_r_r_generated.DIFF,
    sf424_r_r_multi_project_cover_generated.DIFF,
    sf424b_r_r_generated.DIFF,
    sf424b_mandatory_generated.DIFF,
    sf424b_individual_generated.DIFF,
    sf424b_generated.DIFF,
    sf424d_mandatory_generated.DIFF,
    sf424d_generated.DIFF,
    labor_standards_generated.DIFF,
    fra_f_30_generated.DIFF,
    grants_gov_lobbying_generated.DIFF,
    cd511_generated.DIFF,
    nasa_other_project_information_generated.DIFF,
    research_and_related_other_project_information_generated.DIFF,
    sbir_sttr_information_generated.DIFF,
    research_related_personal_data_generated.DIFF,
    afri_project_type_generated.DIFF,
    phs_assignment_request_generated.DIFF,
    neh_state_councils_cover_sheet_generated.DIFF,
    nifa_supplemental_information_generated.DIFF,
    nsf_cover_page_generated.DIFF,
    neh_institutional_profile_generated.DIFF,
    ed_sf424_supplement_generated.DIFF,
]


@pytest.fixture(scope="module", params=DIFFS, ids=lambda d: d.module)
def form(request):
    """One form, flattened. Module-scoped, so each form is read once."""
    return flatten_form.load(request.param)


def _skip_unchecked(form) -> None:
    """Skip a check for a form with rules the checks can't read."""
    if form.diff.unchecked_rules:
        pytest.skip(
            f"{form.diff.module} has unchecked rules: "
            + "; ".join(f"{k}: {why}" for k, why in sorted(form.diff.unchecked_rules.items()))
        )


def _report(found) -> str:
    return "\n".join(f"  {d}" for d in found)


class TestMappingVsXsd:
    """Does the mapping produce only declared elements, every required one, in order?"""

    def test_xml_mapping_does_not_emit_undeclared_elements(self, form):
        _skip_unchecked(form)
        found = mapping_vs_xsd.undeclared_targets(form)
        assert not found, (
            f"{form.diff.module}: the mapping produces elements the XSD doesn't declare:\n"
            + _report(found)
        )

    def test_xml_mapping_not_missing_required_elements(self, form):
        _skip_unchecked(form)
        found = mapping_vs_xsd.unsourced_elements(form)
        assert (
            not found
        ), f"{form.diff.module}: the mapping doesn't produce these required elements:\n" + _report(
            found
        )

    def test_xml_mapping_follows_xsd_element_order(self, form):
        _skip_unchecked(form)
        found = mapping_vs_xsd.out_of_order_elements(form)
        assert (
            not found
        ), f"{form.diff.module}: the mapping produces elements out of order:\n" + _report(found)


class TestMappingVsFormSchema:
    """Does the mapping read every form field, and only fields the form has?"""

    def test_no_form_field_is_missing_from_xml_mapping(self, form):
        _skip_unchecked(form)
        found = [
            d
            for d in mapping_vs_form_schema.unmatched_fields(form)
            if d.kind == DiscrepancyKind.UNMAPPED_FORM_FIELD
        ]
        assert not found, (
            f"{form.diff.module}: the mapping doesn't read these fields, so their answers aren't "
            f"submitted:\n" + _report(found)
        )

    def test_xml_mapping_does_not_read_unknown_form_fields(self, form):
        _skip_unchecked(form)
        found = [
            d
            for d in mapping_vs_form_schema.unmatched_fields(form)
            if d.kind == DiscrepancyKind.UNKNOWN_RULE_SOURCE
        ]
        assert (
            not found
        ), f"{form.diff.module}: rules read fields the form doesn't have:\n" + _report(found)


class TestFormSchemaVsXsd:
    """Does each field only accept values its XSD element allows?"""

    def test_form_does_not_offer_values_outside_xsd_enums(self, form):
        _skip_unchecked(form)
        found = [d for d in form_schema_vs_xsd.rule_differences(form) if d.keyword == "enum"]
        assert (
            not found
        ), f"{form.diff.module}: fields offer values their elements don't list:\n" + _report(found)

    def test_form_does_not_accept_values_outside_xsd_bounds(self, form):
        _skip_unchecked(form)
        found = [
            d
            for d in form_schema_vs_xsd.rule_differences(form)
            if d.keyword in form_schema_vs_xsd.LOOSER
            or d.kind == DiscrepancyKind.RANGE_NOT_IN_PATTERN
        ]
        assert not found, (
            f"{form.diff.module}: fields accept lengths or amounts their elements don't "
            f"allow:\n" + _report(found)
        )

    def test_form_field_types_match_xsd_element_types(self, form):
        _skip_unchecked(form)
        found = [d for d in form_schema_vs_xsd.rule_differences(form) if d.keyword == "type"]
        assert not found, (
            f"{form.diff.module}: fields have a different type from their elements, with no "
            f"value_transform to convert them:\n" + _report(found)
        )


class TestRecordedDifferences:
    """Does the `FormDiff` match what the checks find?"""

    def test_unchecked_rules_are_recorded(self, form):
        """Runs for every form, including those that skip the other checks."""
        found = unchecked_rules.unrecorded(form) + unchecked_rules.stale_entries(form)
        assert not found, (
            f"{form.diff.module}: the rules the checks can't read don't match "
            f"`unchecked_rules`:\n" + _report(found)
        )

    def test_recorded_differences_are_not_stale(self, form):
        _skip_unchecked(form)
        found = mapping_vs_form_schema.stale_entries(form) + form_schema_vs_xsd.stale_entries(form)
        assert not found, f"{form.diff.module}: recorded differences no longer exist:\n" + _report(
            found
        )
