# Machine role for NOFO Builder's automated Word retrieval from the Announcement
# Services (AS) exchange bucket. GrantSolutions owns the bucket in its own AWS
# account and grants this role access in the bucket policy, so the role needs
# matching permissions on this side. The scheduled task that uses the role is
# tracked in HHS/simpler-grants-pdf-builder#1302.

locals {
  announcement_services_exchange = local.environment_config.announcement_services_exchange

  # Temporary workspaces never run the retrieval task.
  enable_announcement_services_role = local.announcement_services_exchange != null && !local.is_temporary

  announcement_services_bucket_arn = try("arn:aws:s3:::${local.announcement_services_exchange.bucket_name}", null)
  announcement_services_prefix     = try(local.announcement_services_exchange.prefix, "")
}

data "aws_caller_identity" "current" {}

resource "aws_iam_role" "announcement_services_retrieval" {
  count = local.enable_announcement_services_role ? 1 : 0

  name               = "${local.service_name}-as-retrieval"
  description        = "NOFO Builder machine role for automated Word retrieval from the Announcement Services exchange bucket"
  assume_role_policy = data.aws_iam_policy_document.announcement_services_retrieval_trust.json
}

data "aws_iam_policy_document" "announcement_services_retrieval_trust" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
    # Only ECS tasks in this account can use the role.
    condition {
      test     = "StringEquals"
      variable = "aws:SourceAccount"
      values   = [data.aws_caller_identity.current.account_id]
    }
  }
}

resource "aws_iam_role_policy" "announcement_services_exchange_access" {
  count = local.enable_announcement_services_role && local.announcement_services_bucket_arn != null ? 1 : 0

  name   = "announcement-services-exchange-access"
  role   = aws_iam_role.announcement_services_retrieval[0].id
  policy = data.aws_iam_policy_document.announcement_services_exchange_access[0].json
}

data "aws_iam_policy_document" "announcement_services_exchange_access" {
  count = local.announcement_services_bucket_arn != null ? 1 : 0

  statement {
    sid       = "ListExchangeFolders"
    actions   = ["s3:ListBucket", "s3:ListBucketVersions"]
    resources = [local.announcement_services_bucket_arn]
    condition {
      test     = "StringLike"
      variable = "s3:prefix"
      values = [for folder in ["incoming", "processed", "failed"] :
        "${local.announcement_services_prefix}${folder}/*"
      ]
    }
  }

  statement {
    sid       = "ReadAndRemoveIncoming"
    actions   = ["s3:GetObject", "s3:GetObjectVersion", "s3:DeleteObject"]
    resources = ["${local.announcement_services_bucket_arn}/${local.announcement_services_prefix}incoming/*"]
  }

  statement {
    sid     = "WriteResults"
    actions = ["s3:PutObject"]
    resources = [for folder in ["processed", "failed"] :
      "${local.announcement_services_bucket_arn}/${local.announcement_services_prefix}${folder}/*"
    ]
  }

  dynamic "statement" {
    for_each = local.announcement_services_exchange.kms_key_arn != null ? [1] : []
    content {
      sid = "UseExchangeKey"
      # Decrypt to read incoming files; GenerateDataKey to write results to an
      # SSE-KMS bucket.
      actions   = ["kms:Decrypt", "kms:GenerateDataKey"]
      resources = [local.announcement_services_exchange.kms_key_arn]
    }
  }
}
