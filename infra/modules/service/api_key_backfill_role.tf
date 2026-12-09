#--------------------------
# API Key Backfill Role
#--------------------------

# Role for the one-off backfill-api-gateway-keys task. It finds API Gateway keys
# that were imported disabled and without a usage plan, enables them, and attaches them to
# this environment's public usage plan.
#
# These permissions live on their own role, not on app_service, so the running API can't
# list, enable or re-plan keys. Only the backfill task runs with this role, passed in with
# bin/run-command --task-role-arn. Remove this file along with the task once the backfill
# has been run in every environment.
resource "aws_iam_role" "api_key_backfill" {
  count = var.enable_api_gateway && var.db_vars != null ? 1 : 0

  name               = "${var.service_name}-api-key-backfill"
  assume_role_policy = data.aws_iam_policy_document.ecs_tasks_assume_role_policy.json
}

data "aws_iam_policy_document" "api_key_backfill" {
  count = var.enable_api_gateway && var.db_vars != null ? 1 : 0

  statement {
    sid     = "AllowListApiKeys"
    actions = ["apigateway:GET"]
    resources = [
      "arn:aws:apigateway:${data.aws_region.current.name}::/apikeys", # GetApiKeys
    ]
  }

  statement {
    sid     = "AllowUpdateApiKeys"
    actions = ["apigateway:PATCH"]
    resources = [
      # API keys are account-wide, so this can't be narrowed to this environment's keys.
      # The task only updates keys that match an active user_api_key row in this
      # environment's database.
      "arn:aws:apigateway:${data.aws_region.current.name}::/apikeys/*", # UpdateApiKey
    ]
  }

  statement {
    sid     = "AllowManagePublicUsagePlanKeys"
    actions = ["apigateway:GET", "apigateway:POST"]
    resources = [
      # GetUsagePlan
      "arn:aws:apigateway:${data.aws_region.current.name}::/usageplans/${aws_api_gateway_usage_plan.api_public_usage_plan[0].id}",
      # GetUsagePlanKeys, CreateUsagePlanKey
      "arn:aws:apigateway:${data.aws_region.current.name}::/usageplans/${aws_api_gateway_usage_plan.api_public_usage_plan[0].id}/keys",
    ]
  }
}

resource "aws_iam_role_policy" "api_key_backfill" {
  count = var.enable_api_gateway && var.db_vars != null ? 1 : 0

  name   = "${var.service_name}-api-key-backfill-role-policy"
  role   = aws_iam_role.api_key_backfill[0].id
  policy = data.aws_iam_policy_document.api_key_backfill[0].json
}

resource "aws_iam_role_policy_attachment" "api_key_backfill_runtime_logs" {
  count = var.enable_api_gateway && var.db_vars != null ? 1 : 0

  role       = aws_iam_role.api_key_backfill[0].name
  policy_arn = aws_iam_policy.runtime_logs.arn
}

resource "aws_iam_role_policy_attachment" "api_key_backfill_db_access" {
  count = var.enable_api_gateway && var.db_vars != null ? 1 : 0

  role       = aws_iam_role.api_key_backfill[0].name
  policy_arn = var.db_vars.app_access_policy_arn
}
