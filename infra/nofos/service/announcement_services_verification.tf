# One on-demand task, not a service or schedule. It never uses the web task's
# app role, environment, secrets, database, or log configuration.
locals {
  as_verify_enabled = local.enable_announcement_services_role && var.environment_name == "infra-dev" && try(local.announcement_services_exchange.verify_incoming_object, false)
  as_verify_name    = "${local.service_name}-as-verify"
  as_verify_path    = "/nofos/infra-dev/as-verification"
  as_verify_source  = "arn:aws:ssm:${local.service_config.region}:${data.aws_caller_identity.current.account_id}:parameter${local.as_verify_path}/source"
}

# The operator supplies only a non-secret test ARN stem to Terraform. Reject
# wildcards, IAM substitutions, and paths outside the agreed fixture grammar.
data "aws_ssm_parameter" "as_verify_stem" {
  count           = local.as_verify_enabled ? 1 : 0
  name            = "${local.as_verify_path}/source"
  with_decryption = false

  lifecycle {
    postcondition {
      condition     = self.type == "String" && can(regex("^arn:aws:s3:::[a-z0-9][a-z0-9-]{1,61}[a-z0-9]/incoming/[A-Za-z0-9][A-Za-z0-9._-]{0,124}$", self.value))
      error_message = "Expected a String ARN stem for the approved Word pair directly under incoming/."
    }
  }
}

resource "aws_iam_role_policy" "as_verify_read" {
  count = local.as_verify_enabled ? 1 : 0
  name  = "read-verification-pair"
  role  = aws_iam_role.announcement_services_retrieval[0].id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = "s3:GetObject"
      Resource = [for version in [7, 8] : "${data.aws_ssm_parameter.as_verify_stem[0].value}_v${version}.docx"]
    }]
  })
}

# Only the ECS agent needs the image and the private input. The application
# role above cannot query Parameter Store, and receives no permission to list the bucket.
resource "aws_iam_role" "as_verify_executor" {
  count              = local.as_verify_enabled ? 1 : 0
  name               = "${local.as_verify_name}-executor"
  assume_role_policy = data.aws_iam_policy_document.announcement_services_retrieval_trust.json
}

resource "aws_iam_role_policy" "as_verify_execution" {
  count = local.as_verify_enabled ? 1 : 0
  name  = "pull-image-and-verification-input"
  role  = aws_iam_role.as_verify_executor[0].id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = "ecr:GetAuthorizationToken", Resource = "*" },
      {
        Effect = "Allow"
        Action = ["ecr:BatchCheckLayerAvailability", "ecr:BatchGetImage", "ecr:GetDownloadUrlForLayer"]
        Resource = [
          local.image_repository_arn,
          # Match the GuardDuty sidecar pull allowed by modules/service/access_control.tf.
          "arn:aws:ecr:us-east-1:593207742271:repository/aws-guardduty-agent-fargate"
        ]
      },
      { Effect = "Allow", Action = "ssm:GetParameters", Resource = local.as_verify_source }
    ]
  })
}

resource "aws_ecs_task_definition" "as_verify" {
  count                    = local.as_verify_enabled ? 1 : 0
  family                   = local.as_verify_name
  task_role_arn            = aws_iam_role.announcement_services_retrieval[0].arn
  execution_role_arn       = aws_iam_role.as_verify_executor[0].arn
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = "512"
  memory                   = "1024"
  container_definitions = jsonencode([{
    name      = "as-verify"
    image     = module.service.image_url
    essential = true
    command   = ["timeout", "--kill-after=10s", "240s", "poetry", "run", "python", "nofos/manage.py", "verify_as_word_retrieval"]
    environment = [
      { name = "ENVIRONMENT", value = "infra-dev" },
      { name = "DEBUG", value = "False" },
      { name = "AWS_REGION", value = local.service_config.region }
    ]
    secrets = [{ name = "AS_VERIFY_SOURCE", valueFrom = local.as_verify_source }]
  }])
  depends_on = [aws_iam_role_policy.as_verify_read, aws_iam_role_policy.as_verify_execution]
}

output "announcement_services_verify_task_arn" {
  description = "Exact DEV verification task revision. Absent when verification is off."
  value       = try(aws_ecs_task_definition.as_verify[0].arn, null)
}
