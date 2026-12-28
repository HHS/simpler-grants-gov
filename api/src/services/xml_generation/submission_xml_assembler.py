"""Assemble complete submission XML with header, forms, and footer."""

import base64
import hashlib
import io
import logging
from typing import Any

from lxml import etree as lxml_etree

from src.db.models.competition_models import Application, ApplicationForm, ApplicationSubmission
from src.form_schema.forms import init_form_registry
from src.services.applications.application_validation import is_form_required
from src.services.xml_generation.config import load_xml_transform_config
from src.services.xml_generation.constants import (
    GRANTS_GOV_NAMESPACES,
    SCHEMA_LOCATION_BASE_URL,
    Namespace,
)
from src.services.xml_generation.header_generator import (
    generate_application_footer_xml,
    generate_application_header_xml,
)
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.utils.closing_tags import write_closing_tags_for_empty_elements

logger = logging.getLogger(__name__)


class SubmissionXMLAssembler:
    """Assembles complete GrantApplication.xml with header, forms, and footer."""

    def __init__(
        self,
        application: Application,
        application_submission: ApplicationSubmission,
        attachment_mapping: dict[str, Any] | None = None,
    ):
        self.application = application
        self.application_submission = application_submission
        self.xml_service = XMLGenerationService()
        self.attachment_mapping = attachment_mapping
        init_form_registry()

    def get_supported_forms(self) -> list[ApplicationForm]:
        """Get list of application forms that are supported for XML generation.

        Filters out forms that are:
        - Not required AND not included in submission
        - Don't have XML transform config

        Returns:
            List of ApplicationForm objects for supported forms only
        """
        supported_forms = []

        for app_form in self.application.application_forms:
            form_name = app_form.form.short_form_name

            # Skip forms that are not required and not included in submission
            if not is_form_required(app_form) and not app_form.is_included_in_submission:
                continue

            if app_form.form.json_to_xml_schema is not None:
                supported_forms.append(app_form)
            else:
                logger.info(
                    f"Skipping form {form_name} for XML generation - no transform config",
                    extra={
                        "application_id": self.application.application_id,
                        "form_id": app_form.form.form_id,
                        "form_name": form_name,
                    },
                )

        return supported_forms

    def generate_complete_submission_xml(self, pretty_print: bool = False) -> str | None:
        """Generate complete GrantApplication.xml with header, forms, and footer."""
        logger.info(
            "Generating complete submission XML",
            extra={"application_id": self.application.application_id},
        )

        # Get supported forms
        supported_forms = self.get_supported_forms()

        if not supported_forms:
            logger.warning(
                "No supported forms found for XML generation",
                extra={"application_id": self.application.application_id},
            )
            return None

        # Generate form XMLs first (hash depends on forms content)
        form_xml_elements = []
        closing_tag_elements: list[list[str]] = []
        for app_form in supported_forms:
            form_name = app_form.form.short_form_name
            logger.info(
                f"Generating XML for form {form_name}",
                extra={
                    "application_id": self.application.application_id,
                    "form_name": form_name,
                },
            )

            try:
                form_xml = self._generate_form_xml(app_form, pretty_print)
                form_xml_elements.append(form_xml)
                closing_tag_elements.append(self._get_empty_elements_with_closing_tag(form_name))
            except Exception:
                logger.exception(
                    f"Failed to generate XML for form {form_name}",
                    extra={
                        "application_id": self.application.application_id,
                        "form_name": form_name,
                    },
                )
                continue

        # Check if we actually generated any form XML
        if not form_xml_elements:
            logger.warning(
                "No forms successfully generated XML - cannot create submission XML",
                extra={"application_id": self.application.application_id},
            )
            return None

        # Compute SHA-1 hash of <grant:Forms> after exclusive C14N (matches Legacy Grants.gov)
        forms_hash = self._compute_forms_hash(form_xml_elements)

        # Generate header XML with hash
        header_xml_str = generate_application_header_xml(
            self.application, hash_value=forms_hash, pretty_print=pretty_print
        )

        # Generate footer XML with hash
        footer_xml_str = generate_application_footer_xml(
            self.application,
            self.application_submission,
            hash_value=forms_hash,
            pretty_print=pretty_print,
        )

        # Assemble complete XML
        complete_xml = self._assemble_xml_components(
            header_xml_str,
            form_xml_elements,
            footer_xml_str,
            pretty_print,
            closing_tag_elements,
        )

        logger.info(
            f"Successfully generated complete submission XML ({len(complete_xml)} bytes)",
            extra={
                "application_id": self.application.application_id,
                "forms_count": len(form_xml_elements),
            },
        )

        return complete_xml

    def _compute_forms_hash(self, form_xml_strings: list[str]) -> str:
        """Compute SHA-1 hash of <grant:Forms> after exclusive C14N, base64-encoded.

        This reproduces the hash algorithm used by Legacy Grants.gov. Both the header and
        footer HashValue fields receive this same value.
        """
        grant_ns = Namespace.GRANT
        nsmap = GRANTS_GOV_NAMESPACES

        # Build a temporary <grant:Forms> element with the same namespace context.
        # Use fromstring directly (not _parse_xml_string) to not alter whitespace and change the hash.
        forms_element = lxml_etree.Element(f"{{{grant_ns}}}Forms", nsmap=nsmap)
        for xml_str in form_xml_strings:
            try:
                element = lxml_etree.fromstring(xml_str.encode())
            except Exception:
                logger.error("Failed to parse form XML string for hash computation")
                raise ValueError("Invalid form XML string - parsing failed") from None
            forms_element.append(element)

        # Exclusive XML canonicalization (C14N) — only includes namespaces actually used
        buf = io.BytesIO()
        lxml_etree.ElementTree(forms_element).write_c14n(buf, exclusive=True, with_comments=False)
        c14n_bytes = buf.getvalue()

        # SHA-1 digest → base64
        sha1_digest = hashlib.sha1(c14n_bytes, usedforsecurity=False).digest()
        return base64.b64encode(sha1_digest).decode("ascii")

    def _get_empty_elements_with_closing_tag(self, form_name: str) -> list[str]:
        """Elements the form wants written as <Name></Name> when empty (see its _xml_config)."""
        xml_config = load_xml_transform_config(form_name).get("_xml_config", {})
        return xml_config.get("empty_elements_with_closing_tag", [])

    def _generate_form_xml(self, app_form: Any, pretty_print: bool = False) -> str:
        """Generate XML for a single application form."""
        form_name = app_form.form.short_form_name
        attachment_mapping = self.attachment_mapping

        request = XMLGenerationRequest(
            application_data=app_form.application_response,
            transform_config=load_xml_transform_config(form_name),
            pretty_print=pretty_print,
            attachment_mapping=attachment_mapping,
        )

        response = self.xml_service.generate_xml(request)

        if not response.success or response.xml_data is None:
            logger.error(
                f"Failed to generate XML for form {form_name}: {response.error_message}",
                extra={
                    "application_id": self.application.application_id,
                    "form_name": form_name,
                },
            )
            raise Exception(f"XML generation failed for form {form_name}: {response.error_message}")

        return response.xml_data

    def _assemble_xml_components(
        self,
        header_xml: str,
        form_xmls: list[str],
        footer_xml: str,
        pretty_print: bool,
        closing_tag_elements: list[list[str]] | None = None,
    ) -> str:
        """Assemble header, forms, and footer into complete XML structure."""
        # Parse individual XML components
        header_element = self._parse_xml_string(header_xml)
        footer_element = self._parse_xml_string(footer_xml)
        form_elements = [self._parse_xml_string(xml) for xml in form_xmls]

        # Parsing writes empty elements as <Name/> again, so put back the closing tags each
        # form asked for, on that form's own XML only
        for form_element, element_names in zip(
            form_elements, closing_tag_elements or [], strict=False
        ):
            write_closing_tags_for_empty_elements(form_element, element_names)

        # Create root element with namespaces
        # Add all required namespaces per Grants.gov specification
        grant_ns = Namespace.GRANT
        nsmap = GRANTS_GOV_NAMESPACES

        # Create GrantApplication element with grant: namespace prefix
        root = lxml_etree.Element(f"{{{grant_ns}}}GrantApplication", nsmap=nsmap)

        # Add xsi:schemaLocation attribute
        # Construct schema URL from competition's legacy_package_id
        schema_url = self._get_schema_location_url()
        if schema_url:
            schema_location = f"{grant_ns} {schema_url}"
            root.set(
                f"{{{nsmap['xsi']}}}schemaLocation",
                schema_location,
            )

        # Add header (must strip XML declaration and use just the element)
        root.append(header_element)

        # Add Forms wrapper with grant: namespace prefix for consistency with legacy
        forms_element = lxml_etree.SubElement(root, f"{{{grant_ns}}}Forms")
        for form_element in form_elements:
            forms_element.append(form_element)

        # Add footer
        root.append(footer_element)

        # Generate final XML string with UTF-8 encoding (uppercase)
        if pretty_print:
            xml_bytes = lxml_etree.tostring(
                root, encoding="UTF-8", xml_declaration=True, pretty_print=True
            )
        else:
            xml_bytes = lxml_etree.tostring(root, encoding="UTF-8", xml_declaration=True)

        return xml_bytes.decode("utf-8").strip()

    def _get_schema_location_url(self) -> str | None:
        """Get the schema location URL for xsi:schemaLocation attribute.

        Constructs the URL from competition's opportunity number, CFDA number, and competition ID.
        Format: https://apply07.grants.gov/apply/opportunities/schemas/agency/oppOPP_NUMBER-cfdaCFDA_NUMBER-cidCOMPETITION_ID.xsd

        Example: https://trainingapply.grants.gov/apply/opportunities/schemas/agency/oppSGG-NK-PNATT-PKG01-cfda10.986-cidSGGNKPNATTPKG01.xsd

        Returns:
            Schema location URL or None if opportunity_number is not set
        """
        opportunity_number = self.application.competition.opportunity.opportunity_number

        if not opportunity_number:
            logger.warning(
                "Competition opportunity_number is not set - cannot generate schema location",
                extra={
                    "application_id": self.application.application_id,
                    "competition_id": self.application.competition.competition_id,
                },
            )
            return None

        # Get assistance listing number from the competition
        # Note: A competition is associated with a single assistance listing (or none)
        cfda_suffix = ""
        opportunity_assistance_listing = self.application.competition.opportunity_assistance_listing

        if opportunity_assistance_listing is not None:
            assistance_listing_number = opportunity_assistance_listing.assistance_listing_number
            if assistance_listing_number:
                cfda_suffix = f"-cfda{assistance_listing_number}"
            else:
                logger.info(
                    "Assistance listing exists but assistance_listing_number is None - XSD filename will not include CFDA",
                    extra={
                        "application_id": self.application.application_id,
                        "competition_id": self.application.competition.competition_id,
                    },
                )
        else:
            logger.info(
                "No assistance listing found for competition - XSD filename will not include CFDA",
                extra={
                    "application_id": self.application.application_id,
                    "competition_id": self.application.competition.competition_id,
                },
            )

        # Legacy Grants.gov appends the competition ID when the competition has one
        public_competition_id = self.application.competition.public_competition_id
        cid_suffix = f"-cid{public_competition_id}" if public_competition_id else ""

        # Construct XSD filename with 'opp' prefix + opportunity number + optional CFDA and competition ID suffixes
        xsd_filename = f"opp{opportunity_number}{cfda_suffix}{cid_suffix}.xsd"
        return f"{SCHEMA_LOCATION_BASE_URL}/{xsd_filename}"

    def _parse_xml_string(self, xml_string: str) -> lxml_etree.Element:
        """Parse XML string into element tree."""
        try:
            # Parse the XML string
            parser = lxml_etree.XMLParser(remove_blank_text=True)
            root = lxml_etree.fromstring(xml_string.encode("utf-8"), parser=parser)
            return root
        except Exception:
            # Don't log exception details as they may contain PII from the XML
            logger.error("Failed to parse XML string")
            raise ValueError("Invalid XML string - parsing failed") from None
