import csv
import io
from unittest.mock import Mock, patch

import boto3
import pytest
from botocore.exceptions import ClientError
from botocore.stub import Stubber

from src.adapters.aws.api_gateway_adapter import (
    ApiGatewayConfig,
    ApiKeyImportError,
    ApiKeyImportResponse,
    _clear_mock_import_responses,
    _get_mock_import_responses,
    add_api_key_to_usage_plan,
    enable_api_key,
    get_boto_api_gateway_client,
    import_api_key,
    list_api_keys,
    list_usage_plan_key_ids,
)


class TestApiGatewayConfig:
    """Test the configuration class for API Gateway."""

    def test_config_defaults(self, monkeypatch):
        """Test that configuration requires default_usage_plan_id to be set."""
        from pydantic import ValidationError

        # Clear any existing environment variable
        monkeypatch.delenv("API_GATEWAY_DEFAULT_USAGE_PLAN_ID", raising=False)

        # Should raise a ValidationError when required field is missing
        with pytest.raises(ValidationError):
            ApiGatewayConfig()

    def test_config_from_environment(self, monkeypatch):
        """Test that configuration can be loaded from environment variables."""
        monkeypatch.setenv("API_GATEWAY_DEFAULT_USAGE_PLAN_ID", "test-plan-123")
        config = ApiGatewayConfig()

        assert config.default_usage_plan_id == "test-plan-123"


class TestGetBotoApiGatewayClient:
    """Test the boto3 client factory function."""

    @patch("src.adapters.aws.api_gateway_adapter.get_boto_session")
    def test_uses_default_session(self, mock_get_session):
        """Test that default session is used when none provided."""
        mock_session = Mock()
        mock_get_session.return_value = mock_session

        get_boto_api_gateway_client()

        mock_get_session.assert_called_once()
        mock_session.client.assert_called_once_with("apigateway")

    def test_uses_provided_session(self):
        """Test that provided session is used."""
        mock_session = Mock()

        get_boto_api_gateway_client(session=mock_session)

        mock_session.client.assert_called_once_with("apigateway")


class TestImportApiKeyFunction:
    """Test the main import_api_key function."""

    def setup_method(self):
        """Clear mock responses before each test."""
        _clear_mock_import_responses()

    @patch("src.adapters.aws.api_gateway_adapter.is_local_aws")
    def test_local_mock_import(self, mock_is_local):
        """Test that mock response is returned when running locally."""
        mock_is_local.return_value = True

        response = import_api_key(
            api_key="test-key-12345",
            name="Test API Key",
            description="Test description",
            enabled=True,
            usage_plan_id="test-plan-123",
        )

        # Verify the response structure
        assert response.name == "Test API Key"
        assert response.description == "Test description"
        assert response.enabled is True
        assert response.id.startswith("mock-")
        assert response.stage_keys == []
        assert response.tags == {}

        # Verify the mock response was stored
        mock_responses = _get_mock_import_responses()
        assert len(mock_responses) == 1

        request_data, response_data = mock_responses[0]
        assert request_data["api_key"] == "test-key-12345"
        assert request_data["name"] == "Test API Key"
        assert request_data["description"] == "Test description"
        assert request_data["enabled"] is True
        assert request_data["usage_plan_id"] == "test-plan-123"

    @patch("src.adapters.aws.api_gateway_adapter.is_local_aws")
    @patch("src.adapters.aws.api_gateway_adapter.get_boto_api_gateway_client")
    def test_real_aws_import_success(self, mock_get_client, mock_is_local):
        """Test successful API key import with real AWS client."""
        mock_is_local.return_value = False

        # Mock the boto3 client responses
        mock_boto_client = Mock()
        mock_get_client.return_value = mock_boto_client

        # Mock the import_api_keys response
        mock_boto_client.import_api_keys.return_value = {"ids": ["api-key-123"], "warnings": []}

        # Mock the get_api_key response
        mock_boto_client.get_api_key.return_value = {
            "id": "api-key-123",
            "name": "Test API Key",
            "description": "Test description",
            "enabled": True,
            "stageKeys": [],
            "tags": {},
        }

        response = import_api_key(
            api_key="test-key-12345",
            name="Test API Key",
            description="Test description",
            enabled=True,
        )

        # Verify the boto3 calls were made correctly
        expected_csv = "name,key,description,enabled,usageplanIds\nTest API Key,test-key-12345,Test description,true,\n"
        mock_boto_client.import_api_keys.assert_called_once_with(
            body=expected_csv.encode("utf-8"),
            format="csv",
            failOnWarnings=True,
        )
        mock_boto_client.get_api_key.assert_called_once_with(
            apiKey="api-key-123", includeValue=False
        )

        # Verify the response
        assert response.id == "api-key-123"
        assert response.name == "Test API Key"
        assert response.description == "Test description"
        assert response.enabled is True

    @patch("src.adapters.aws.api_gateway_adapter.is_local_aws")
    @patch("src.adapters.aws.api_gateway_adapter.get_boto_api_gateway_client")
    def test_real_aws_import_with_usage_plan(self, mock_get_client, mock_is_local):
        """Test API key import with usage plan association via CSV format."""
        mock_is_local.return_value = False

        mock_boto_client = Mock()
        mock_get_client.return_value = mock_boto_client

        # Mock responses
        mock_boto_client.import_api_keys.return_value = {"ids": ["api-key-123"], "warnings": []}

        mock_boto_client.get_api_key.return_value = {
            "id": "api-key-123",
            "name": "Test API Key",
            "description": "Test description",
            "enabled": True,
            "stageKeys": [],
            "tags": {},
        }

        response = import_api_key(
            api_key="test-key-12345",
            name="Test API Key",
            description="Test description",
            enabled=True,
            usage_plan_id="test-plan-123",
        )

        # Verify the CSV format includes the usage plan ID
        expected_csv = "name,key,description,enabled,usageplanIds\nTest API Key,test-key-12345,Test description,true,test-plan-123\n"
        mock_boto_client.import_api_keys.assert_called_once_with(
            body=expected_csv.encode("utf-8"),
            format="csv",
            failOnWarnings=True,
        )

        # Verify no separate usage plan association call is made
        mock_boto_client.create_usage_plan_key.assert_not_called()

        assert response.id == "api-key-123"

    @patch("src.adapters.aws.api_gateway_adapter.is_local_aws")
    @patch("src.adapters.aws.api_gateway_adapter.get_boto_api_gateway_client")
    def test_real_aws_import_values_with_commas_and_quotes(self, mock_get_client, mock_is_local):
        """Test that commas and quotes in values don't shift the CSV columns."""
        mock_is_local.return_value = False

        mock_boto_client = Mock()
        mock_get_client.return_value = mock_boto_client

        mock_boto_client.import_api_keys.return_value = {"ids": ["api-key-123"], "warnings": []}
        mock_boto_client.get_api_key.return_value = {
            "id": "api-key-123",
            "name": 'My "key", for testing',
            "enabled": True,
        }

        import_api_key(
            api_key="test-key-12345",
            name='My "key", for testing',
            description="API key for api_key_id=abc, user_id=def",
            enabled=True,
            usage_plan_id="test-plan-123",
        )

        body = mock_boto_client.import_api_keys.call_args.kwargs["body"].decode("utf-8")
        rows = list(csv.DictReader(io.StringIO(body)))

        assert rows == [
            {
                "name": 'My "key", for testing',
                "key": "test-key-12345",
                "description": "API key for api_key_id=abc, user_id=def",
                "enabled": "true",
                "usageplanIds": "test-plan-123",
            }
        ]

    @patch("src.adapters.aws.api_gateway_adapter.is_local_aws")
    @patch("src.adapters.aws.api_gateway_adapter.get_boto_api_gateway_client")
    def test_real_aws_import_enabled_mismatch(self, mock_get_client, mock_is_local, caplog):
        """Test that an error is raised if the imported key's enabled state doesn't match."""
        mock_is_local.return_value = False

        mock_boto_client = Mock()
        mock_get_client.return_value = mock_boto_client

        mock_boto_client.import_api_keys.return_value = {"ids": ["api-key-123"], "warnings": []}
        mock_boto_client.get_api_key.return_value = {
            "id": "api-key-123",
            "name": "Test API Key",
            "enabled": False,
        }

        with pytest.raises(
            ApiKeyImportError, match="API key imported to AWS API Gateway with disabled state"
        ):
            import_api_key(api_key="test-key-12345", name="Test API Key", enabled=True)

        error_records = [
            record
            for record in caplog.records
            if record.message == "API key imported to AWS API Gateway with disabled state"
        ]
        assert len(error_records) == 1
        assert error_records[0].levelname == "ERROR"
        assert error_records[0].gateway_key_id == "api-key-123"
        assert error_records[0].expected_enabled is True
        assert error_records[0].actual_enabled is False

    @patch("src.adapters.aws.api_gateway_adapter.is_local_aws")
    @patch("src.adapters.aws.api_gateway_adapter.get_boto_api_gateway_client")
    def test_real_aws_import_with_warnings(self, mock_get_client, mock_is_local, caplog):
        """Test API key import that generates warnings."""
        mock_is_local.return_value = False

        mock_boto_client = Mock()
        mock_get_client.return_value = mock_boto_client

        # Mock response with warnings
        mock_boto_client.import_api_keys.return_value = {
            "ids": ["api-key-123"],
            "warnings": ["Key already exists"],
        }

        mock_boto_client.get_api_key.return_value = {
            "id": "api-key-123",
            "name": "Test API Key",
            "description": None,
            "enabled": True,
            "stageKeys": [],
            "tags": {},
        }

        response = import_api_key(api_key="test-key-12345", name="Test API Key", enabled=True)

        # Verify warning was logged
        assert "API Gateway import warnings" in caplog.text
        # Verify warning details are in the log records
        warning_records = [
            record for record in caplog.records if "API Gateway import warnings" in record.message
        ]
        assert len(warning_records) > 0
        assert hasattr(warning_records[0], "warnings")
        assert "Key already exists" in warning_records[0].warnings

        assert response.id == "api-key-123"

    @patch("src.adapters.aws.api_gateway_adapter.is_local_aws")
    @patch("src.adapters.aws.api_gateway_adapter.get_boto_api_gateway_client")
    def test_real_aws_import_no_key_ids_returned(self, mock_get_client, mock_is_local):
        """Test error handling when no key IDs are returned."""
        mock_is_local.return_value = False

        mock_boto_client = Mock()
        mock_get_client.return_value = mock_boto_client

        # Mock response with no IDs
        mock_boto_client.import_api_keys.return_value = {"ids": [], "warnings": []}

        with pytest.raises(
            ApiKeyImportError, match="No API key IDs returned from import operation"
        ):
            import_api_key(api_key="test-key-12345", name="Test API Key", enabled=True)

    def test_csv_format_generation(self):
        """Test that CSV format is generated correctly for different inputs."""
        # Test with all fields
        with patch("src.adapters.aws.api_gateway_adapter.is_local_aws", return_value=True):
            import_api_key(
                api_key="test-key-123",
                name="My API Key",
                description="Key description",
                enabled=True,
            )

            responses = _get_mock_import_responses()
            assert len(responses) == 1

        # Test with no description
        _clear_mock_import_responses()
        with patch("src.adapters.aws.api_gateway_adapter.is_local_aws", return_value=True):
            import_api_key(
                api_key="test-key-456", name="Another Key", description=None, enabled=False
            )

            responses = _get_mock_import_responses()
            assert len(responses) == 1
            request_data, _ = responses[0]
            assert request_data["description"] is None
            assert request_data["enabled"] is False


class TestMockResponseHelpers:
    """Test the mock response helper functions."""

    def setup_method(self):
        """Clear mock responses before each test."""
        _clear_mock_import_responses()

    def test_clear_mock_responses(self):
        """Test that mock responses can be cleared."""
        # Add some mock responses
        with patch("src.adapters.aws.api_gateway_adapter.is_local_aws", return_value=True):
            import_api_key("key1", "name1")
            import_api_key("key2", "name2")

        assert len(_get_mock_import_responses()) == 2

        _clear_mock_import_responses()

        assert len(_get_mock_import_responses()) == 0

    def test_get_mock_responses(self):
        """Test that mock responses can be retrieved."""
        _clear_mock_import_responses()

        with patch("src.adapters.aws.api_gateway_adapter.is_local_aws", return_value=True):
            import_api_key("test-key", "Test Name", "Test Description")

        responses = _get_mock_import_responses()
        assert len(responses) == 1

        request_data, response_data = responses[0]
        assert request_data["api_key"] == "test-key"
        assert request_data["name"] == "Test Name"
        assert request_data["description"] == "Test Description"
        assert isinstance(response_data, ApiKeyImportResponse)
        assert response_data.name == "Test Name"


@pytest.fixture
def stubbed_client():
    client = boto3.client(
        "apigateway",
        region_name="us-east-1",
        aws_access_key_id="testing",
        aws_secret_access_key="testing",
    )
    with Stubber(client) as stubber:
        yield client, stubber
        stubber.assert_no_pending_responses()


class TestBackfillHelpers:
    """Stubber checks each request against the API Gateway service model."""

    def test_list_api_keys_follows_pagination(self, stubbed_client):
        client, stubber = stubbed_client
        stubber.add_response(
            "get_api_keys",
            {
                "items": [{"id": "key1", "name": "one", "description": "d1", "enabled": False}],
                "position": "next-page",
            },
            {"includeValues": False},
        )
        stubber.add_response(
            "get_api_keys",
            {"items": [{"id": "key2", "name": "two", "enabled": True}]},
            {"includeValues": False, "position": "next-page"},
        )

        keys = list_api_keys(client)

        assert [(k.id, k.description, k.enabled) for k in keys] == [
            ("key1", "d1", False),
            ("key2", None, True),
        ]

    def test_list_usage_plan_key_ids(self, stubbed_client):
        client, stubber = stubbed_client
        stubber.add_response("get_usage_plan", {"id": "plan1"}, {"usagePlanId": "plan1"})
        stubber.add_response(
            "get_usage_plan_keys",
            {"items": [{"id": "key1"}, {"id": "key2"}]},
            {"usagePlanId": "plan1"},
        )

        assert list_usage_plan_key_ids(client, "plan1") == {"key1", "key2"}

    def test_list_usage_plan_key_ids_missing_plan(self, stubbed_client):
        client, stubber = stubbed_client
        stubber.add_client_error(
            "get_usage_plan", service_error_code="NotFoundException", http_status_code=404
        )

        with pytest.raises(ClientError):
            list_usage_plan_key_ids(client, "missing")

    def test_enable_api_key(self, stubbed_client):
        client, stubber = stubbed_client
        stubber.add_response(
            "update_api_key",
            {"id": "key1", "enabled": True},
            {
                "apiKey": "key1",
                "patchOperations": [{"op": "replace", "path": "/enabled", "value": "true"}],
            },
        )

        enable_api_key(client, "key1")

    def test_add_api_key_to_usage_plan(self, stubbed_client):
        client, stubber = stubbed_client
        stubber.add_response(
            "create_usage_plan_key",
            {"id": "key1", "type": "API_KEY"},
            {"usagePlanId": "plan1", "keyId": "key1", "keyType": "API_KEY"},
        )

        add_api_key_to_usage_plan(client, "key1", "plan1")
