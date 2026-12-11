import io
import logging

import pytest

from src.constants.lookup_constants import ApplicationStatus, Privilege
from src.legacy_soap_api.grantors import schemas as grantor_schemas
from src.legacy_soap_api.grantors.services import get_submission_list, get_submission_list_response
from src.legacy_soap_api.legacy_soap_api_auth import SOAPAuth
from src.legacy_soap_api.legacy_soap_api_config import (
    GRANTOR_SOAP_ACTION_PATH,
    SimplerSoapAPI,
    SOAPOperationConfig,
)
from src.legacy_soap_api.legacy_soap_api_schemas import (
    SOAPRequest,
    SoapRequestStreamer,
    SOAPResponse,
)
from src.legacy_soap_api.legacy_soap_api_utils import SOAPInvalidFilter
from src.legacy_soap_api.soap_payload_handler import SOAPPayload, get_soap_operation_dict
from tests.conftest import BaseTestClass
from tests.lib.data_factories import setup_cert_user
from tests.src.db.models.factories import (
    AgencyFactory,
    ApplicationSubmissionFactory,
    ApplicationSubmissionRetrievedFactory,
    ApplicationSubmissionTrackingNumberFactory,
)


def _make_soap_request(
    soap_client_certificate,
    status=None,
    tracking_number=None,
    invalid_filter=None,
    filter_type=None,
    filter_value=None,
):
    request_xml = (
        '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" '
        'xmlns:agen="http://apply.grants.gov/services/AgencyWebServices-V2.0" '
        'xmlns:gran="http://apply.grants.gov/system/GrantsCommonElements-V1.0">'
        "<soapenv:Header/>"
        "<soapenv:Body>"
        "<agen:GetSubmissionListRequest>"
    )
    if status:
        request_xml += (
            "<gran:ExpandedApplicationFilter>"
            "<gran:FilterType>Status</gran:FilterType>"
            f"<gran:FilterValue>{status}</gran:FilterValue>"
            "</gran:ExpandedApplicationFilter>"
        )
    if tracking_number:
        request_xml += (
            "<gran:ExpandedApplicationFilter>"
            "<gran:FilterType>GrantsGovTrackingNumber</gran:FilterType>"
            f"<gran:FilterValue>GRANT{tracking_number}</gran:FilterValue>"
            "</gran:ExpandedApplicationFilter>"
        )
    if invalid_filter:
        request_xml += (
            "<gran:ExpandedApplicationFilter>"
            "<gran:FilterType>XXXXXXXXXXXXXXXXXXXXXXX</gran:FilterType>"
            f"<gran:FilterValue>{invalid_filter}</gran:FilterValue>"
            "</gran:ExpandedApplicationFilter>"
        )
    if filter_type and filter_value is not None:
        request_xml += (
            "<gran:ExpandedApplicationFilter>"
            f"<gran:FilterType>{filter_type}</gran:FilterType>"
            f"<gran:FilterValue>{filter_value}</gran:FilterValue>"
            "</gran:ExpandedApplicationFilter>"
        )

    request_xml += "</agen:GetSubmissionListRequest>" "</soapenv:Body>" "</soapenv:Envelope>"
    return SOAPRequest(
        data=SoapRequestStreamer(stream=io.BytesIO(request_xml.encode("utf-8"))),
        full_path="x",
        headers={},
        method="POST",
        api_name=SimplerSoapAPI.GRANTORS,
        operation_name="GetSubmissionListRequest",
        auth=SOAPAuth(certificate=soap_client_certificate),
    )


def _make_operation_config():
    return SOAPOperationConfig(
        request_operation_name="GetSubmissionListRequest",
        response_operation_name="GetSubmissionListResponse",
        privileges={Privilege.LEGACY_AGENCY_VIEWER},
        always_call_simpler=True,
        soap_action=f"{GRANTOR_SOAP_ACTION_PATH}/GetSubmissionList",
    )


def _setup_submission(agency, application_status=ApplicationStatus.ACCEPTED):
    return ApplicationSubmissionFactory.create(
        application__competition__opportunity__agency_code=agency.agency_code,
        application__application_status=application_status,
    )


class TestGetSubmissionListResponseStatusFilter(BaseTestClass):
    @pytest.fixture(scope="class")
    def setup_data(self, db_session, enable_factory_create):
        agency = AgencyFactory.create()
        submission = _setup_submission(agency, ApplicationStatus.ACCEPTED)
        ApplicationSubmissionTrackingNumberFactory.create(application_submission=submission)
        ApplicationSubmissionRetrievedFactory.create(application_submission=submission)
        for _ in range(3):
            sub = _setup_submission(agency, ApplicationStatus.ACCEPTED)
            ApplicationSubmissionRetrievedFactory.create(
                application_submission=sub,
            )
        _setup_submission(agency, ApplicationStatus.ACCEPTED)
        tracking_number = f"GRANT{submission.legacy_tracking_number}"
        _, _, soap_client_certificate, _ = setup_cert_user(agency, {Privilege.LEGACY_AGENCY_VIEWER})
        return {
            "agency": agency,
            "submission": submission,
            "tracking_number": tracking_number,
            "soap_client_certificate": soap_client_certificate,
        }

    def test_get_submission_list_filters_on_agency_tracking_number_assigned(
        self, db_session, enable_factory_create, setup_data
    ):
        soap_request = _make_soap_request(
            setup_data["soap_client_certificate"], status="Agency Tracking Number Assigned"
        )
        payload = SOAPPayload(soap_payload=soap_request.data.head().decode())
        soap_operation_dict = get_soap_operation_dict(str(payload.payload), payload.operation_name)
        schema = grantor_schemas.GetSubmissionListRequest(**soap_operation_dict)
        simpler_submissions = get_submission_list(
            db_session=db_session,
            request=schema,
            soap_request=soap_request,
            soap_config=_make_operation_config(),
        )
        result = get_submission_list_response(
            simpler_submissions=simpler_submissions,
            proxy_response=SOAPResponse(data="", status_code=200, headers={}),
        )
        assert result.success is True
        assert result.available_application_number == 1
        assert result.submission_info[0].grants_gov_tracking_number == setup_data["tracking_number"]
        assert (
            result.submission_info[0].grants_gov_application_status
            == "Agency Tracking Number Assigned"
        )

    def test_get_submission_list_raises_exception_for_invalid_filter(
        self, db_session, enable_factory_create, setup_data, caplog
    ):
        caplog.set_level(logging.INFO)
        soap_request = _make_soap_request(
            setup_data["soap_client_certificate"],
            status="Agency Tracking Number Assigned",
            invalid_filter="X",
        )
        payload = SOAPPayload(soap_payload=soap_request.data.head().decode())
        soap_operation_dict = get_soap_operation_dict(str(payload.payload), payload.operation_name)
        with pytest.raises(SOAPInvalidFilter):
            grantor_schemas.GetSubmissionListRequest(**soap_operation_dict)

    def test_get_submission_list_agency_tracking_number_assigned_filter_supercedes_received_by_agency(
        self, db_session, enable_factory_create, setup_data
    ):
        soap_request = _make_soap_request(
            setup_data["soap_client_certificate"], status="Received by Agency"
        )
        payload = SOAPPayload(soap_payload=soap_request.data.head().decode())
        soap_operation_dict = get_soap_operation_dict(str(payload.payload), payload.operation_name)
        schema = grantor_schemas.GetSubmissionListRequest(**soap_operation_dict)
        simpler_submissions = get_submission_list(
            db_session=db_session,
            request=schema,
            soap_request=soap_request,
            soap_config=_make_operation_config(),
        )
        result = get_submission_list_response(
            simpler_submissions=simpler_submissions,
            proxy_response=SOAPResponse(data="", status_code=200, headers={}),
        )
        assert result.success is True
        assert setup_data["tracking_number"] not in [
            submission.grants_gov_tracking_number for submission in result.submission_info
        ]
        assert "Agency Tracking Number Assigned" not in [
            submission.grants_gov_tracking_number for submission in result.submission_info
        ]

    def test_get_submission_list_filters_on_received_by_agency(
        self, db_session, enable_factory_create, setup_data
    ):
        soap_request = _make_soap_request(
            setup_data["soap_client_certificate"], status="Received by Agency"
        )
        payload = SOAPPayload(soap_payload=soap_request.data.head().decode())
        soap_operation_dict = get_soap_operation_dict(str(payload.payload), payload.operation_name)
        schema = grantor_schemas.GetSubmissionListRequest(**soap_operation_dict)
        simpler_submissions = get_submission_list(
            db_session=db_session,
            request=schema,
            soap_request=soap_request,
            soap_config=_make_operation_config(),
        )
        result = get_submission_list_response(
            simpler_submissions=simpler_submissions,
            proxy_response=SOAPResponse(data="", status_code=200, headers={}),
        )
        assert result.success is True
        assert result.available_application_number == 3
        application_status = [
            submission.grants_gov_application_status for submission in result.submission_info
        ]
        assert len(set(application_status)) == 1
        assert application_status[0] == "Received by Agency"

    def test_get_submission_list_received_by_tracking_number_filter_does_not_return_agency_tracking_number_assigned_status(
        self, db_session, enable_factory_create, setup_data
    ):
        soap_request = _make_soap_request(
            setup_data["soap_client_certificate"], status="Received by Agency"
        )
        payload = SOAPPayload(soap_payload=soap_request.data.head().decode())
        soap_operation_dict = get_soap_operation_dict(str(payload.payload), payload.operation_name)
        schema = grantor_schemas.GetSubmissionListRequest(**soap_operation_dict)
        simpler_submissions = get_submission_list(
            db_session=db_session,
            request=schema,
            soap_request=soap_request,
            soap_config=_make_operation_config(),
        )
        result = get_submission_list_response(
            simpler_submissions=simpler_submissions,
            proxy_response=SOAPResponse(data="", status_code=200, headers={}),
        )
        assert result.success is True
        assert result.available_application_number == 3
        application_status = [
            submission.grants_gov_application_status for submission in result.submission_info
        ]
        assert len(set(application_status)) == 1
        assert application_status[0] == "Received by Agency"

    def test_get_submission_list_agency_tracking_number_received_filter_supersedes_application_status(
        self, db_session, enable_factory_create, setup_data
    ):
        soap_request = _make_soap_request(setup_data["soap_client_certificate"], status="Validated")
        payload = SOAPPayload(soap_payload=soap_request.data.head().decode())
        soap_operation_dict = get_soap_operation_dict(str(payload.payload), payload.operation_name)
        schema = grantor_schemas.GetSubmissionListRequest(**soap_operation_dict)
        simpler_submissions = get_submission_list(
            db_session=db_session,
            request=schema,
            soap_request=soap_request,
            soap_config=_make_operation_config(),
        )
        result = get_submission_list_response(
            simpler_submissions=simpler_submissions,
            proxy_response=SOAPResponse(data="", status_code=200, headers={}),
        )
        assert result.success is True
        assert result.available_application_number == 1
        application_status = [
            submission.grants_gov_application_status for submission in result.submission_info
        ]
        assert len(set(application_status)) == 1
        assert application_status[0] == "Validated"

    @pytest.mark.parametrize(
        "filter_type,filter_value",
        [
            ("Status", "XYZ"),
            ("GrantsGovTrackingNumber", "GRANT9999999999"),
            ("CFDANumber", "99.999"),
            ("FundingOpportunityNumber", "FON-DOES-NOT-EXIST"),
            ("OpportunityID", "9999999"),
            ("PackageID", "PKG00000000"),
        ],
    )
    def test_get_submission_list_no_results_when_filter_matches_nothing(
        self, db_session, enable_factory_create, setup_data, filter_type, filter_value
    ):
        """AC: When no applications meet the filtering criteria, return no applications.
        This covers all supported filter types — whether the value is gibberish (e.g. Status='XYZ')
        or simply doesn't match any data in the DB."""
        soap_request = _make_soap_request(
            setup_data["soap_client_certificate"],
            filter_type=filter_type,
            filter_value=filter_value,
        )
        payload = SOAPPayload(soap_payload=soap_request.data.head().decode())
        soap_operation_dict = get_soap_operation_dict(str(payload.payload), payload.operation_name)
        schema = grantor_schemas.GetSubmissionListRequest(**soap_operation_dict)
        simpler_submissions = get_submission_list(
            db_session=db_session,
            request=schema,
            soap_request=soap_request,
            soap_config=_make_operation_config(),
        )
        result = get_submission_list_response(
            simpler_submissions=simpler_submissions,
            proxy_response=SOAPResponse(data="", status_code=200, headers={}),
        )
        assert result.success is True
        assert result.available_application_number == 0

    def test_get_submission_list_unrecognized_status_ignored_when_other_filters_present(
        self, db_session, enable_factory_create, setup_data
    ):
        """When Status is unrecognized but other filters are present, Status is ignored and the
        other filters apply normally. Verified against the live Grants.gov training endpoint."""
        soap_request = _make_soap_request(
            setup_data["soap_client_certificate"],
            status="XYZ",
            tracking_number=setup_data["submission"].legacy_tracking_number,
        )
        payload = SOAPPayload(soap_payload=soap_request.data.head().decode())
        soap_operation_dict = get_soap_operation_dict(str(payload.payload), payload.operation_name)
        schema = grantor_schemas.GetSubmissionListRequest(**soap_operation_dict)
        simpler_submissions = get_submission_list(
            db_session=db_session,
            request=schema,
            soap_request=soap_request,
            soap_config=_make_operation_config(),
        )
        result = get_submission_list_response(
            simpler_submissions=simpler_submissions,
            proxy_response=SOAPResponse(data="", status_code=200, headers={}),
        )
        assert result.success is True
        assert result.available_application_number == 1
        assert result.submission_info[0].grants_gov_tracking_number == setup_data["tracking_number"]

    def test_get_submission_list_response_does_not_include_grants_gov_application_status_if_it_is_none(
        self, db_session, enable_factory_create, setup_data
    ):
        submission = ApplicationSubmissionFactory.create(
            application__competition__opportunity__agency_code=setup_data["agency"].agency_code,
            application__application_status=None,
        )
        soap_request = _make_soap_request(
            setup_data["soap_client_certificate"], tracking_number=submission.legacy_tracking_number
        )
        payload = SOAPPayload(soap_payload=soap_request.data.head().decode())
        soap_operation_dict = get_soap_operation_dict(str(payload.payload), payload.operation_name)
        schema = grantor_schemas.GetSubmissionListRequest(**soap_operation_dict)
        simpler_submissions = get_submission_list(
            db_session=db_session,
            request=schema,
            soap_request=soap_request,
            soap_config=_make_operation_config(),
        )
        result = get_submission_list_response(
            simpler_submissions=simpler_submissions,
            proxy_response=SOAPResponse(data="", status_code=200, headers={}),
        )
        get_submission_list_response_dict = result.submission_info[0].to_soap_envelope_dict(
            "GetSubmissionListResponse"
        )["Envelope"]["Body"]["GetSubmissionListResponse"]
        assert result.success is True
        assert "GrantsGovApplicationStatus" not in get_submission_list_response_dict.keys()


# Fake legacy proxy response with 2 Workspace submissions,
# reflecting what legacy returns when filtering by Web/Workspace.
_LEGACY_WORKSPACE_PROXY_XML = (
    b'<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"'
    b' xmlns:ns2="http://apply.grants.gov/services/AgencyWebServices-V2.0">'
    b"<soap:Body>"
    b"<ns2:GetSubmissionListResponse>"
    b"<ns2:SubmissionInfo>"
    b"<GrantsGovTrackingNumber>GRANT9000001</GrantsGovTrackingNumber>"
    b"<SubmissionMethod>Workspace</SubmissionMethod>"
    b"</ns2:SubmissionInfo>"
    b"<ns2:SubmissionInfo>"
    b"<GrantsGovTrackingNumber>GRANT9000002</GrantsGovTrackingNumber>"
    b"<SubmissionMethod>Workspace</SubmissionMethod>"
    b"</ns2:SubmissionInfo>"
    b"</ns2:GetSubmissionListResponse>"
    b"</soap:Body>"
    b"</soap:Envelope>"
)


class TestGetSubmissionListSubmissionMethodFilter(BaseTestClass):
    @pytest.fixture(scope="class")
    def setup_data(self, db_session, enable_factory_create):
        agency = AgencyFactory.create()
        for _ in range(3):
            _setup_submission(agency)
        _, _, soap_client_certificate, _ = setup_cert_user(agency, {Privilege.LEGACY_AGENCY_VIEWER})
        return {
            "agency": agency,
            "soap_client_certificate": soap_client_certificate,
        }

    @pytest.mark.parametrize("filter_value", ["Web", "web", "WEB", "Workspace", "workspace"])
    def test_get_submission_list_submission_method_web_or_workspace_returns_both_sources(
        self, db_session, enable_factory_create, setup_data, filter_value
    ):
        """Web and Workspace both map to Simpler's web submissions.

        Combined response: 3 Simpler (web) + 2 Legacy (Workspace) = 5.
        """
        soap_request = _make_soap_request(
            setup_data["soap_client_certificate"],
            filter_type="SubmissionMethod",
            filter_value=filter_value,
        )
        payload = SOAPPayload(soap_payload=soap_request.data.head().decode())
        soap_operation_dict = get_soap_operation_dict(str(payload.payload), payload.operation_name)
        schema = grantor_schemas.GetSubmissionListRequest(**soap_operation_dict)
        simpler_submissions = get_submission_list(
            db_session=db_session,
            request=schema,
            soap_request=soap_request,
            soap_config=_make_operation_config(),
        )
        result = get_submission_list_response(
            simpler_submissions=simpler_submissions,
            proxy_response=SOAPResponse(
                data=_LEGACY_WORKSPACE_PROXY_XML, status_code=200, headers={}
            ),
        )
        assert result.success is True
        assert result.available_application_number == 5
        submission_methods = [s.submission_method for s in result.submission_info]
        assert submission_methods.count("web") == 3
        assert submission_methods.count("Workspace") == 2


class TestGetSubmissionListPackageIDFilter(BaseTestClass):
    @pytest.fixture(scope="class")
    def setup_data(self, db_session, enable_factory_create):
        agency = AgencyFactory.create()
        # Submission whose competition has a known legacy_package_id
        target_submission = ApplicationSubmissionFactory.create(
            application__competition__opportunity__agency_code=agency.agency_code,
            application__competition__legacy_package_id="PKG00137790",
        )
        # Submission whose competition has a different legacy_package_id — should NOT appear
        ApplicationSubmissionFactory.create(
            application__competition__opportunity__agency_code=agency.agency_code,
            application__competition__legacy_package_id="PKG00000001",
        )
        _, _, soap_client_certificate, _ = setup_cert_user(agency, {Privilege.LEGACY_AGENCY_VIEWER})
        return {
            "agency": agency,
            "target_submission": target_submission,
            "soap_client_certificate": soap_client_certificate,
        }

    def test_get_submission_list_filters_by_package_id(
        self, db_session, enable_factory_create, setup_data
    ):
        soap_request = _make_soap_request(
            setup_data["soap_client_certificate"],
            filter_type="PackageID",
            filter_value="PKG00137790",
        )
        payload = SOAPPayload(soap_payload=soap_request.data.head().decode())
        soap_operation_dict = get_soap_operation_dict(str(payload.payload), payload.operation_name)
        schema = grantor_schemas.GetSubmissionListRequest(**soap_operation_dict)
        simpler_submissions = get_submission_list(
            db_session=db_session,
            request=schema,
            soap_request=soap_request,
            soap_config=_make_operation_config(),
        )
        result = get_submission_list_response(
            simpler_submissions=simpler_submissions,
            proxy_response=SOAPResponse(data="", status_code=200, headers={}),
        )
        assert result.success is True
        assert result.available_application_number == 1
        assert (
            result.submission_info[0].grants_gov_tracking_number
            == f"GRANT{setup_data['target_submission'].legacy_tracking_number}"
        )

    def test_get_submission_list_unrecognized_status_ignored_when_package_id_present(
        self, db_session, enable_factory_create, setup_data
    ):
        """PackageID filter still applies even when Status is unrecognized.
        Verifies that has_other_filters is set before the Status check runs."""
        soap_request = _make_soap_request(
            setup_data["soap_client_certificate"],
            status="XYZ",
            filter_type="PackageID",
            filter_value="PKG00137790",
        )
        payload = SOAPPayload(soap_payload=soap_request.data.head().decode())
        soap_operation_dict = get_soap_operation_dict(str(payload.payload), payload.operation_name)
        schema = grantor_schemas.GetSubmissionListRequest(**soap_operation_dict)
        simpler_submissions = get_submission_list(
            db_session=db_session,
            request=schema,
            soap_request=soap_request,
            soap_config=_make_operation_config(),
        )
        result = get_submission_list_response(
            simpler_submissions=simpler_submissions,
            proxy_response=SOAPResponse(data="", status_code=200, headers={}),
        )
        assert result.success is True
        assert result.available_application_number == 1
        assert (
            result.submission_info[0].grants_gov_tracking_number
            == f"GRANT{setup_data['target_submission'].legacy_tracking_number}"
        )
