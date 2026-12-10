"""Tests for EPA Key Contacts form XML generation.

This module tests the XML generation for the EPA Key Contacts form,
ensuring that the generated XML matches the legacy Grants.gov XML output format.

XSD Reference: https://apply07.grants.gov/apply/forms/schemas/EPA_KeyContacts_2_0-V2.0.xsd
"""

from datetime import date
from pathlib import Path

import pytest
from lxml import etree as lxml_etree

from src.form_schema.forms import epa_key_contacts, epa_key_contacts_generated
from src.services.xml_generation.models import XMLGenerationRequest
from src.services.xml_generation.service import XMLGenerationService
from src.services.xml_generation.submission_xml_assembler import SubmissionXMLAssembler
from src.services.xml_generation.validation.xsd_validator import XSDValidator
from tests.src.db.models.factories import (
    AgencyFactory,
    ApplicationFactory,
    ApplicationFormFactory,
    ApplicationSubmissionFactory,
    CompetitionFactory,
    CompetitionFormFactory,
    OpportunityAssistanceListingFactory,
    OpportunityFactory,
)

# The hand-written form and the one generated from forms/specs write the same XML.
EPA_KEY_CONTACTS_FORMS = [
    pytest.param(
        (epa_key_contacts.EPA_KEY_CONTACT_v2_0, epa_key_contacts.FORM_XML_TRANSFORM_RULES),
        id="handwritten",
    ),
    pytest.param(
        (epa_key_contacts_generated.FORM, epa_key_contacts_generated.FORM_XML_TRANSFORM_RULES),
        id="generated",
    ),
]


@pytest.fixture(params=EPA_KEY_CONTACTS_FORMS)
def epa_key_contacts_form(request):
    """An EPA Key Contacts form and the rules it writes its XML with."""
    return request.param


def _create_sample_contact_person(prefix="Dr.", first_name="John", last_name="Smith"):
    """Create a sample contact person data structure."""
    return {
        "name": {
            "prefix": prefix,
            "first_name": first_name,
            "middle_name": "A",
            "last_name": last_name,
            "suffix": "Jr.",
        },
        "title": "Director",
        "address": {
            "street1": "123 Main Street",
            "street2": "Suite 100",
            "city": "Washington",
            "state": "DC",
            "zip_code": "20001",
            "country": "USA: UNITED STATES",
        },
        "phone": "202-555-1234",
        "fax": "202-555-5678",
        "email": "john.smith@example.org",
    }


class TestEPAKeyContactsXMLGeneration:
    """Test cases for EPA Key Contacts XML generation service."""

    @pytest.fixture(autouse=True)
    def _use_epa_key_contacts_form(self, epa_key_contacts_form):
        self.form, self.transform_rules = epa_key_contacts_form

    def test_generate_epa_key_contacts_xml_basic_success(self):
        """Test basic EPA Key Contacts XML generation with one contact."""
        application_data = {
            "authorized_representative": _create_sample_contact_person(
                prefix="Ms.", first_name="Jane", last_name="Doe"
            ),
        }

        service = XMLGenerationService()
        request = XMLGenerationRequest(
            application_data=application_data,
            transform_config=self.transform_rules,
        )

        response = service.generate_xml(request)

        assert response.success is True
        assert response.xml_data is not None
        assert response.error_message is None

        xml_data = response.xml_data
        # Root element
        assert "KeyContactPersons_2_0" in xml_data
        # AuthorizedRepresentative section
        assert "AuthorizedRepresentative" in xml_data
        # Name fields with globLib namespace
        assert "FirstName>Jane<" in xml_data
        assert "LastName>Doe<" in xml_data

    def test_generate_epa_key_contacts_xml_all_contacts(self):
        """Test EPA Key Contacts XML generation with all four contact types."""
        application_data = {
            "authorized_representative": _create_sample_contact_person(
                prefix="Mr.", first_name="John", last_name="Smith"
            ),
            "payee": _create_sample_contact_person(
                prefix="Ms.", first_name="Jane", last_name="Doe"
            ),
            "administrative_contact": _create_sample_contact_person(
                prefix="Dr.", first_name="Robert", last_name="Johnson"
            ),
            "project_manager": _create_sample_contact_person(
                prefix="Prof.", first_name="Emily", last_name="Williams"
            ),
        }

        service = XMLGenerationService()
        request = XMLGenerationRequest(
            application_data=application_data,
            transform_config=self.transform_rules,
        )

        response = service.generate_xml(request)

        assert response.success is True
        xml_data = response.xml_data

        # All four contact sections should be present
        assert "AuthorizedRepresentative>" in xml_data
        assert "Payee>" in xml_data
        # Note: XSD has typo "AdminstrativeContact" not "AdministrativeContact"
        assert "AdminstrativeContact>" in xml_data
        assert "ProjectManager>" in xml_data

        # Verify each contact's name
        assert "FirstName>John<" in xml_data
        assert "FirstName>Jane<" in xml_data
        assert "FirstName>Robert<" in xml_data
        assert "FirstName>Emily<" in xml_data

    def test_generate_epa_key_contacts_xml_contact_person_structure(self):
        """Test that ContactPersonDataTypeV3 structure is correctly generated."""
        application_data = {
            "authorized_representative": {
                "name": {
                    "prefix": "Dr.",
                    "first_name": "Alice",
                    "middle_name": "B",
                    "last_name": "Chen",
                    "suffix": "PhD",
                },
                "title": "Principal Investigator",
                "address": {
                    "street1": "456 Science Drive",
                    "street2": "Building 5",
                    "city": "Boston",
                    "state": "MA",
                    "zip_code": "02101",
                    "country": "USA: UNITED STATES",
                },
                "phone": "617-555-1234",
                "fax": "617-555-5678",
                "email": "alice.chen@university.edu",
            },
        }

        service = XMLGenerationService()
        request = XMLGenerationRequest(
            application_data=application_data,
            transform_config=self.transform_rules,
        )

        response = service.generate_xml(request)

        assert response.success is True
        xml_data = response.xml_data

        # Verify Name structure
        assert "Name>" in xml_data
        assert "PrefixName>Dr.<" in xml_data
        assert "FirstName>Alice<" in xml_data
        assert "MiddleName>B<" in xml_data
        assert "LastName>Chen<" in xml_data
        assert "SuffixName>PhD<" in xml_data

        # Verify Title
        assert "Title>Principal Investigator<" in xml_data

        # Verify Address structure
        assert "Address>" in xml_data
        assert "Street1>456 Science Drive<" in xml_data
        assert "Street2>Building 5<" in xml_data
        assert "City>Boston<" in xml_data
        assert "State>MA<" in xml_data
        assert "ZipPostalCode>02101<" in xml_data
        assert "Country>USA: UNITED STATES<" in xml_data

        # Verify contact info
        assert "Phone>617-555-1234<" in xml_data
        assert "Fax>617-555-5678<" in xml_data
        assert "Email>alice.chen@university.edu<" in xml_data

    def test_generate_epa_key_contacts_xml_namespace_and_version(self):
        """Test that EPA Key Contacts XML includes proper namespace and version attribute."""
        application_data = {
            "authorized_representative": _create_sample_contact_person(),
        }

        service = XMLGenerationService()
        request = XMLGenerationRequest(
            application_data=application_data,
            transform_config=self.transform_rules,
        )

        response = service.generate_xml(request)

        assert response.success is True
        xml_data = response.xml_data

        # Verify namespace
        assert (
            'xmlns:EPA_KeyContacts_2_0="http://apply.grants.gov/forms/EPA_KeyContacts_2_0-V2.0"'
            in xml_data
        )
        # Verify FormVersion attribute
        assert 'FormVersion="2.0"' in xml_data

    def test_generate_epa_key_contacts_xml_minimal_contact(self):
        """Test EPA Key Contacts XML with minimal required contact fields."""
        # Minimal contact with just required fields
        application_data = {
            "payee": {
                "name": {
                    "first_name": "Simple",
                    "last_name": "Person",
                },
                "address": {
                    "street1": "789 Simple St",
                    "city": "Anytown",
                    "state": "CA",
                    "zip_code": "90210",
                },
                "phone": "555-123-4567",
            },
        }

        service = XMLGenerationService()
        request = XMLGenerationRequest(
            application_data=application_data,
            transform_config=self.transform_rules,
        )

        response = service.generate_xml(request)

        assert response.success is True
        xml_data = response.xml_data

        # Verify payee section
        assert "Payee>" in xml_data
        assert "FirstName>Simple<" in xml_data
        assert "LastName>Person<" in xml_data
        assert "Phone>555-123-4567<" in xml_data

    def test_generate_epa_key_contacts_xml_empty_form(self):
        """EPA Key Contacts XML generation with no contacts (empty form).

        All contact elements are optional in the XSD, so an empty form generates just
        the root element with its required FormVersion attribute.
        """
        application_data: dict = {}

        service = XMLGenerationService()
        request = XMLGenerationRequest(
            application_data=application_data,
            transform_config=self.transform_rules,
        )

        response = service.generate_xml(request)

        assert response.success is True
        assert response.xml_data is not None
        assert "KeyContactPersons_2_0" in response.xml_data
        assert 'FormVersion="2.0"' in response.xml_data

    def test_epa_key_contacts_matches_legacy_xml_structure(self):
        """Verify generated XML structure matches legacy grants.gov format (GRANT00848297).

        Legacy format (grants.gov training system output):
            <KeyContactPersons_2_0
                    xmlns:globLib="http://apply.grants.gov/system/GlobalLibrary-V2.0"
                    EPA_KeyContacts_2_0:FormVersion="2.0"
                    xmlns:EPA_KeyContacts_2_0="http://apply.grants.gov/forms/EPA_KeyContacts_2_0-V2.0">
                <AuthorizedRepresentative>
                    <Name xmlns:globLib="...">
                        <FirstName xmlns:globLib="...">foo</FirstName>
                        <LastName xmlns:globLib="...">foo</LastName>
                    </Name>
                    <Address xmlns:globLib="...">
                        <Street1 xmlns:globLib="...">foo</Street1>
                        <City xmlns:globLib="...">foo</City>
                        <State xmlns:globLib="...">AK: Alaska</State>
                        <ZipPostalCode xmlns:globLib="...">123451234</ZipPostalCode>
                        <Country xmlns:globLib="...">USA: UNITED STATES</Country>
                    </Address>
                    <Phone xmlns:globLib="...">1231231234</Phone>
                </AuthorizedRepresentative>
                <Payee> ... </Payee>
                <AdminstrativeContact> ... </AdminstrativeContact>
                <ProjectManager> ... </ProjectManager>
            </KeyContactPersons_2_0>

        Simpler generates (semantically equivalent — same local names, same namespace URIs,
        namespace declarations hoisted to root rather than re-declared inline on each element):
            <EPA_KeyContacts_2_0:KeyContactPersons_2_0
                    xmlns:EPA_KeyContacts_2_0="http://apply.grants.gov/forms/EPA_KeyContacts_2_0-V2.0"
                    xmlns:globLib="http://apply.grants.gov/system/GlobalLibrary-V2.0"
                    EPA_KeyContacts_2_0:FormVersion="2.0">
                <EPA_KeyContacts_2_0:AuthorizedRepresentative>
                    <globLib:Name>
                        <globLib:FirstName>foo</globLib:FirstName>
                        <globLib:LastName>foo</globLib:LastName>
                    </globLib:Name>
                    <globLib:Address>
                        <globLib:Street1>foo</globLib:Street1>
                        <globLib:City>foo</globLib:City>
                        <globLib:State>AK: Alaska</globLib:State>
                        <globLib:ZipPostalCode>123451234</globLib:ZipPostalCode>
                        <globLib:Country>USA: UNITED STATES</globLib:Country>
                    </globLib:Address>
                    <globLib:Phone>1231231234</globLib:Phone>
                </EPA_KeyContacts_2_0:AuthorizedRepresentative>
                <EPA_KeyContacts_2_0:Payee> ... </EPA_KeyContacts_2_0:Payee>
                <EPA_KeyContacts_2_0:AdminstrativeContact> ... </EPA_KeyContacts_2_0:AdminstrativeContact>
                <EPA_KeyContacts_2_0:ProjectManager> ... </EPA_KeyContacts_2_0:ProjectManager>
            </EPA_KeyContacts_2_0:KeyContactPersons_2_0>
        """
        EPA_NS = "http://apply.grants.gov/forms/EPA_KeyContacts_2_0-V2.0"
        GLOB_NS = "http://apply.grants.gov/system/GlobalLibrary-V2.0"

        # Input data matching the legacy XML test submission (GRANT00848297)
        application_data = {
            "authorized_representative": {
                "name": {"first_name": "foo", "last_name": "foo"},
                "address": {
                    "street1": "foo",
                    "city": "foo",
                    "state": "AK: Alaska",
                    "zip_code": "123451234",
                    "country": "USA: UNITED STATES",
                },
                "phone": "1231231234",
            },
            "payee": {
                "name": {"first_name": "foo", "last_name": "foo"},
                "address": {
                    "street1": "foo",
                    "city": "foo",
                    "state": "AL: Alabama",
                    "zip_code": "123451234",
                    "country": "USA: UNITED STATES",
                },
                "phone": "1231231234",
            },
            "administrative_contact": {
                "name": {"first_name": "foo", "last_name": "foo"},
                "address": {
                    "street1": "foo",
                    "city": "foo",
                    "state": "AK: Alaska",
                    "zip_code": "123451234",
                    "country": "USA: UNITED STATES",
                },
                "phone": "1231231234",
            },
            "project_manager": {
                "name": {"first_name": "foo", "last_name": "foo"},
                "address": {
                    "street1": "foo",
                    "city": "foo",
                    "state": "AL: Alabama",
                    "zip_code": "123451234",
                    "country": "USA: UNITED STATES",
                },
                "phone": "1231231234",
            },
        }

        service = XMLGenerationService()
        request = XMLGenerationRequest(
            application_data=application_data,
            transform_config=self.transform_rules,
            pretty_print=True,
        )
        response = service.generate_xml(request)
        assert response.success is True

        root = lxml_etree.fromstring(response.xml_data.encode("utf-8"))

        # Root element: KeyContactPersons_2_0 in EPA namespace
        assert root.tag == f"{{{EPA_NS}}}KeyContactPersons_2_0"
        assert root.get(f"{{{EPA_NS}}}FormVersion") == "2.0"

        # All four contact roles must be present in order (per XSD sequence)
        for role in ["AuthorizedRepresentative", "Payee", "AdminstrativeContact", "ProjectManager"]:
            assert root.find(f"{{{EPA_NS}}}{role}") is not None, f"Missing {role}"

        # Verify AuthorizedRepresentative structure in detail
        auth_rep = root.find(f"{{{EPA_NS}}}AuthorizedRepresentative")

        # Name element in globLib namespace (legacy: <Name xmlns:globLib="...">)
        name_el = auth_rep.find(f"{{{GLOB_NS}}}Name")
        assert name_el is not None
        assert name_el.find(f"{{{GLOB_NS}}}FirstName").text.strip() == "foo"
        assert name_el.find(f"{{{GLOB_NS}}}LastName").text.strip() == "foo"

        # Address in globLib namespace with all sub-elements
        addr_el = auth_rep.find(f"{{{GLOB_NS}}}Address")
        assert addr_el is not None
        assert addr_el.find(f"{{{GLOB_NS}}}Street1").text.strip() == "foo"
        assert addr_el.find(f"{{{GLOB_NS}}}City").text.strip() == "foo"
        assert addr_el.find(f"{{{GLOB_NS}}}State").text.strip() == "AK: Alaska"
        assert addr_el.find(f"{{{GLOB_NS}}}ZipPostalCode").text.strip() == "123451234"
        assert addr_el.find(f"{{{GLOB_NS}}}Country").text.strip() == "USA: UNITED STATES"

        # Phone in globLib namespace (legacy: <Phone xmlns:globLib="...">)
        assert auth_rep.find(f"{{{GLOB_NS}}}Phone").text.strip() == "1231231234"


# --------------------------------------------------------------------------- #
# Snapshot regression test                                                      #
# --------------------------------------------------------------------------- #

_SNAPSHOT_PATH = Path(__file__).parent / "snapshots" / "epa_key_contacts_2_0.xml"


def _snapshot_contact(initials: str, first_name: str, last_name: str) -> dict:
    """A contact with every field filled, so the snapshot covers each element."""
    return {
        "name": {
            "prefix": "Dr.",
            "first_name": first_name,
            "middle_name": "A.",
            "last_name": last_name,
            "suffix": "Jr.",
        },
        "title": f"{initials} Title",
        "address": {
            "street1": "123 Main Street",
            "street2": "Suite 100",
            "city": "Washington",
            "state": "DC: District of Columbia",
            "zip_code": "200011234",
            "country": "USA: UNITED STATES",
        },
        "phone": "2025550100",
        "fax": "2025550101",
        "email": f"{first_name.lower()}.{last_name.lower()}@example.org",
    }


# Data used to generate the pinned snapshot. Must stay in sync with the file.
_SNAPSHOT_DATA = {
    "authorized_representative": _snapshot_contact("AR", "Jane", "Doe"),
    "payee": _snapshot_contact("PY", "John", "Smith"),
    "administrative_contact": _snapshot_contact("AC", "Alex", "Lee"),
    "project_manager": _snapshot_contact("PM", "Sam", "Park"),
}


class TestEPAKeyContactsSnapshot:
    """Regression snapshot test pinning the full generated XML output.

    To regenerate after an intentional change, write the XML that
    XMLGenerationService generates from _SNAPSHOT_DATA to
    snapshots/epa_key_contacts_2_0.xml.
    """

    @pytest.fixture(autouse=True)
    def _use_epa_key_contacts_form(self, epa_key_contacts_form):
        self.form, self.transform_rules = epa_key_contacts_form

    def test_full_xml_matches_snapshot(self):
        """Generated XML with all four contacts must match the stored snapshot."""
        response = XMLGenerationService().generate_xml(
            XMLGenerationRequest(
                application_data=_SNAPSHOT_DATA, transform_config=self.transform_rules
            )
        )
        assert response.success, response.error_message

        expected = _SNAPSHOT_PATH.read_text()
        assert response.xml_data == expected


class TestEPAKeyContactsXSDValidation:
    """XSD validation tests for EPA Key Contacts form XML."""

    @pytest.fixture(autouse=True)
    def _use_epa_key_contacts_form(self, epa_key_contacts_form):
        self.form, self.transform_rules = epa_key_contacts_form

    @pytest.fixture
    def xsd_validator(self):
        """Create XSD validator."""
        xsd_dir = Path(__file__).parents[4] / "src/services/xml_generation/xsds"
        if not xsd_dir.exists():
            pytest.skip("XSD directory not found. Run 'flask task fetch-xsds' to download schemas.")
        xsd_path = xsd_dir / "EPA_KeyContacts_2_0-V2.0.xsd"
        if not xsd_path.exists():
            pytest.skip(
                "EPA_KeyContacts_2_0-V2.0.xsd not found. "
                "Run 'flask task fetch-xsds' to download schemas."
            )
        return XSDValidator(xsd_dir)

    def _get_xsd_file_path(self, xsd_validator: XSDValidator, xsd_url: str):
        """Convert XSD URL to file path."""
        xsd_filename = xsd_url.split("/")[-1]
        return xsd_validator.xsd_dir / xsd_filename

    @pytest.fixture
    def epa_key_contacts_application(self, enable_factory_create, seed_form_registry):
        """Create an application with EPA Key Contacts form and realistic data."""
        agency = AgencyFactory.create()

        opportunity = OpportunityFactory.create(
            opportunity_number="TEST-EPA-KC-001",
            opportunity_title="EPA Key Contacts Test Opportunity",
            agency_code=agency.agency_code,
        )

        assistance_listing = OpportunityAssistanceListingFactory.create(
            opportunity=opportunity, assistance_listing_number="66.001"
        )

        competition = CompetitionFactory.create(
            opportunity=opportunity,
            public_competition_id="TEST-EPA-KC-COMP-001",
            opening_date=date(2025, 1, 1),
            closing_date=date(2025, 12, 31),
            opportunity_assistance_listing=assistance_listing,
            competition_forms=[],
        )

        epa_kc_form = self.form

        application = ApplicationFactory.create(
            competition=competition, application_name="EPA Key Contacts Test Application"
        )

        competition_form = CompetitionFormFactory.create(competition=competition, form=epa_kc_form)

        # Create application form with XSD-compliant data
        ApplicationFormFactory.create(
            application=application,
            competition_form=competition_form,
            application_response={
                "authorized_representative": {
                    "name": {
                        "prefix": "Dr.",
                        "first_name": "John",
                        "middle_name": "A",
                        "last_name": "Smith",
                        "suffix": "Jr.",
                    },
                    "title": "Executive Director",
                    "address": {
                        "street1": "123 Main Street",
                        "street2": "Suite 100",
                        "city": "Washington",
                        "state": "DC: District of Columbia",
                        "zip_code": "20001",
                        "country": "USA: UNITED STATES",
                    },
                    "phone": "202-555-1234",
                    "fax": "202-555-5678",
                    "email": "john.smith@example.org",
                },
                "payee": {
                    "name": {
                        "first_name": "Jane",
                        "last_name": "Doe",
                    },
                    "title": "Financial Officer",
                    "address": {
                        "street1": "456 Finance Drive",
                        "city": "Boston",
                        "state": "MA: Massachusetts",
                        "zip_code": "02101",
                        "country": "USA: UNITED STATES",
                    },
                    "phone": "617-555-9999",
                    "email": "jane.doe@example.org",
                },
            },
        )

        return application

    def test_epa_key_contacts_submission_xml_validates_against_xsd(
        self, epa_key_contacts_application, xsd_validator
    ):
        """Test that complete EPA Key Contacts submission XML validates against XSD schema."""
        application_submission = ApplicationSubmissionFactory.create(
            application=epa_key_contacts_application,
            legacy_tracking_number=77777777,
        )

        assembler = SubmissionXMLAssembler(epa_key_contacts_application, application_submission)
        xml_string = assembler.generate_complete_submission_xml(pretty_print=True)

        assert xml_string is not None
        assert len(xml_string) > 0

        parser = lxml_etree.XMLParser(remove_blank_text=True)
        root = lxml_etree.fromstring(xml_string.encode("utf-8"), parser=parser)

        epa_ns = "{http://apply.grants.gov/forms/EPA_KeyContacts_2_0-V2.0}"
        ns = {"grant": "http://apply.grants.gov/system/MetaGrantApplication"}

        forms_element = root.find(".//grant:Forms", namespaces=ns)
        assert forms_element is not None, "Forms element not found in submission XML"

        epa_elements = forms_element.findall(f".//{epa_ns}KeyContactPersons_2_0")
        assert len(epa_elements) == 1, "Expected exactly one KeyContactPersons_2_0 element"

        epa_element = epa_elements[0]
        epa_xml = lxml_etree.tostring(epa_element, encoding="unicode")

        xsd_path = self._get_xsd_file_path(
            xsd_validator,
            "https://apply07.grants.gov/apply/forms/schemas/EPA_KeyContacts_2_0-V2.0.xsd",
        )
        validation_result = xsd_validator.validate_xml(epa_xml, xsd_path)

        assert validation_result["valid"], (
            f"EPA Key Contacts XSD validation failed:\n"
            f"Error: {validation_result['error_message']}\n"
            f"Generated XML:\n{epa_xml[:2000]}"
        )

    def test_epa_key_contacts_empty_form_validates_against_xsd(
        self, enable_factory_create, xsd_validator, seed_form_registry
    ):
        """Test that EPA Key Contacts with no contacts validates against XSD (all elements are optional)."""
        agency = AgencyFactory.create()

        opportunity = OpportunityFactory.create(
            opportunity_number="TEST-EPA-KC-EMPTY-001",
            opportunity_title="EPA Key Contacts Empty Test",
            agency_code=agency.agency_code,
        )

        assistance_listing = OpportunityAssistanceListingFactory.create(
            opportunity=opportunity, assistance_listing_number="66.002"
        )

        competition = CompetitionFactory.create(
            opportunity=opportunity,
            public_competition_id="TEST-EPA-KC-EMPTY-COMP",
            opening_date=date(2025, 1, 1),
            closing_date=date(2025, 12, 31),
            opportunity_assistance_listing=assistance_listing,
            competition_forms=[],
        )

        epa_kc_form = self.form

        application = ApplicationFactory.create(
            competition=competition,
            application_name="EPA Key Contacts Empty Test Application",
        )

        competition_form = CompetitionFormFactory.create(competition=competition, form=epa_kc_form)

        # Empty form - no contacts
        ApplicationFormFactory.create(
            application=application,
            competition_form=competition_form,
            application_response={},
        )

        application_submission = ApplicationSubmissionFactory.create(
            application=application,
            legacy_tracking_number=88888888,
        )

        assembler = SubmissionXMLAssembler(application, application_submission)

        xml_string = assembler.generate_complete_submission_xml(pretty_print=True)
        assert xml_string is not None

        parser = lxml_etree.XMLParser(remove_blank_text=True)
        root = lxml_etree.fromstring(xml_string.encode("utf-8"), parser=parser)

        epa_ns = "{http://apply.grants.gov/forms/EPA_KeyContacts_2_0-V2.0}"
        ns = {"grant": "http://apply.grants.gov/system/MetaGrantApplication"}

        forms_element = root.find(".//grant:Forms", namespaces=ns)
        epa_elements = forms_element.findall(f".//{epa_ns}KeyContactPersons_2_0")
        assert len(epa_elements) == 1

        epa_xml = lxml_etree.tostring(epa_elements[0], encoding="unicode")

        xsd_path = self._get_xsd_file_path(
            xsd_validator,
            "https://apply07.grants.gov/apply/forms/schemas/EPA_KeyContacts_2_0-V2.0.xsd",
        )
        validation_result = xsd_validator.validate_xml(epa_xml, xsd_path)

        assert validation_result["valid"], (
            f"EPA Key Contacts empty validation failed:\n"
            f"Error: {validation_result['error_message']}\n"
            f"Generated XML:\n{epa_xml}"
        )
