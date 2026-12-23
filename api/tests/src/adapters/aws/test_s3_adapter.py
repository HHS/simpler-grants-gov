import boto3
import botocore.config

from src.adapters.aws.s3_adapter import S3Config, get_s3_client


def test_get_s3_client_reuses_default_client(reset_aws_env_vars):
    assert get_s3_client() is get_s3_client()


def test_get_s3_client_uses_new_client_for_other_endpoint(reset_aws_env_vars, monkeypatch):
    default_client = get_s3_client()
    monkeypatch.setenv("AWS_S3_ENDPOINT_URL", "http://localhost:5001")

    other_client = get_s3_client()

    assert other_client is not default_client
    assert other_client.meta.endpoint_url == "http://localhost:5001"
    assert get_s3_client() is other_client


def test_get_s3_client_creates_client_for_custom_settings(reset_aws_env_vars):
    s3_config = S3Config()
    default_client = get_s3_client(s3_config)

    session_client = get_s3_client(s3_config, session=boto3.Session(region_name="us-east-1"))
    config_client = get_s3_client(s3_config, boto_config=botocore.config.Config())

    assert session_client is not default_client
    assert config_client is not default_client
