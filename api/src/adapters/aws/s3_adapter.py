import functools

import boto3
import botocore.client
import botocore.config
from pydantic import Field

from src.adapters.aws import get_aws_config, get_boto_session, is_local_aws
from src.util.env_config import PydanticBaseEnvConfig


class S3Config(PydanticBaseEnvConfig):
    # We should generally not need to set this except
    # locally to use s3mock
    aws_s3_endpoint_url: str | None = Field(alias="AWS_S3_ENDPOINT_URL", default=None)
    presigned_s3_duration: int = 900  # 15 minutes in seconds

    # CDN URL for public files - if set, will be used instead of presigned URLs
    cdn_url: str | None = None

    ### S3 Buckets
    # note that we default these to None
    # so that we don't need to set all of these for every
    # process that uses S3

    # Note these env vars get set as "s3://..."
    public_files_bucket_path: str = Field(alias="PUBLIC_FILES_BUCKET")
    draft_files_bucket_path: str = Field(alias="DRAFT_FILES_BUCKET")
    file_scan_bucket_path: str = Field(alias="FILE_SCAN_BUCKET")


def get_s3_client(
    s3_config: S3Config | None = None,
    session: boto3.Session | None = None,
    boto_config: botocore.config.Config | None = None,
) -> botocore.client.BaseClient:
    """Return an S3 client. Without a ``session`` or ``boto_config``, return this process's
    shared client for the endpoint and region. Creating a session and client loads botocore's
    service models, which takes most of a second, and boto3 clients are thread-safe.
    """
    if s3_config is None:
        s3_config = S3Config()

    if session is None and boto_config is None:
        return _get_default_s3_client(
            s3_config.aws_s3_endpoint_url, get_aws_config().aws_region, is_local_aws()
        )

    return _create_s3_client(s3_config.aws_s3_endpoint_url, session, boto_config)


@functools.cache
def _get_default_s3_client(
    endpoint_url: str | None, aws_region: str, local_aws: bool
) -> botocore.client.BaseClient:
    """Create the shared client for ``get_s3_client``. ``aws_region`` and ``local_aws`` are
    part of the cache key, because they change the session the client uses.
    """
    return _create_s3_client(endpoint_url, None, None)


def _create_s3_client(
    endpoint_url: str | None,
    session: boto3.Session | None,
    boto_config: botocore.config.Config | None,
) -> botocore.client.BaseClient:
    params = {}
    if endpoint_url is not None:
        params["endpoint_url"] = endpoint_url

    if boto_config is None:
        boto_config = botocore.config.Config(
            signature_version="s3v4",
            request_checksum_calculation="when_required",
            response_checksum_validation="when_required",
            # Force path-style addressing (s3.<region>.amazonaws.com/<bucket>).
            # Virtual-hosted-style requests (<bucket>.s3.amazonaws.com) fail with
            # HTTP 500 from inside our VPC, which surfaces as smart_open's
            # "bucket does not exist, or is forbidden for access" on multipart uploads.
            s3={"addressing_style": "path"},
        )

    params["config"] = boto_config

    if session is None:
        session = get_boto_session()

    return session.client("s3", region_name=get_aws_config().aws_region, **params)
