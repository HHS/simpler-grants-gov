output "public_endpoint" {
  description = "The public endpoint for the service."
  value       = local.has_public_alb ? "http://${aws_lb.alb[0].dns_name}" : null
}

output "cdn_endpoint" {
  description = <<EOT
    The CloudFront distribution's own *.cloudfront.net domain name, i.e. the value a DNS
    record for the CDN's alias has to point at. Null when the service has no CDN.
  EOT
  value       = local.enable_cdn ? aws_cloudfront_distribution.cdn[0].domain_name : null
}

output "cdn_distribution_id" {
  description = "The CloudFront distribution's ID, which is what CloudFront API errors name. Null when the service has no CDN."
  value       = local.enable_cdn ? aws_cloudfront_distribution.cdn[0].id : null
}

output "cdn_aliases" {
  description = "The alternate domain names attached to the CloudFront distribution, empty when it only serves its default name."
  value       = local.enable_cdn ? aws_cloudfront_distribution.cdn[0].aliases : []
}

output "cluster_name" {
  value = aws_ecs_cluster.cluster.name
}

output "internal_alb_security_group_id" {
  description = "Security group of the internal ALB, null when the service has none"
  value       = local.has_internal_alb ? aws_security_group.internal_alb[0].id : null
}

output "load_balancer_arn_suffix" {
  description = "The ARN suffix for use with CloudWatch Metrics."
  value       = local.has_public_alb ? aws_lb.alb[0].arn_suffix : null
}

output "application_log_group" {
  value = aws_cloudwatch_log_group.service_logs.name
}

output "application_log_stream_prefix" {
  value = local.log_stream_prefix
}

output "migrator_role_arn" {
  description = "ARN for role to use for migration"
  value       = length(aws_iam_role.migrator_task) > 0 ? aws_iam_role.migrator_task[0].arn : null
}

output "opensearch_write_role_arn" {
  description = "ARN for role to use for OpenSearch write operations"
  value       = length(aws_iam_role.opensearch_write) > 0 ? aws_iam_role.opensearch_write[0].arn : null
}

output "submission_consumer_role_arn" {
  description = "ARN for role to use for the submission consumer"
  value       = length(aws_iam_role.submission_consumer) > 0 ? aws_iam_role.submission_consumer[0].arn : null
}

output "api_key_backfill_role_arn" {
  description = "ARN for role to use for the one-off backfill-api-gateway-keys task"
  value       = length(aws_iam_role.api_key_backfill) > 0 ? aws_iam_role.api_key_backfill[0].arn : null
}

output "cluster_arn" {
  value = aws_ecs_cluster.cluster.arn
}

output "task_definition_arn" {
  value = aws_ecs_task_definition.app.arn
}

output "app_service_arn" {
  value = aws_iam_role.app_service.arn
}

output "task_role_arn" {
  value = aws_iam_role.task_executor.arn
}

output "app_security_group_id" {
  value = aws_security_group.app.id
}

output "service_logs_arn" {
  value = aws_cloudwatch_log_group.service_logs.arn
}

output "image_url" {
  description = "image url for the app container"
  value       = local.image_url
}

output "environment_variables" {
  description = "environment variable for the app container"
  value       = local.environment_variables
}

output "nr_host_log_forwarder_arn" {
  description = "ARN of the New Relic host log forwarder Lambda"
  value       = aws_lambda_function.nr_host_log_forwarder.arn
}

output "nr_host_log_forwarder_name" {
  description = "Name of the New Relic host log forwarder Lambda"
  value       = aws_lambda_function.nr_host_log_forwarder.function_name
}

output "s3_bucket_ids" {
  description = "Map of s3_buckets keys to their generated bucket IDs."
  value       = { for k, v in aws_s3_bucket.s3_buckets : k => v.id }
}

output "s3_bucket_arns" {
  description = "Map of s3_buckets keys to their generated bucket ARNs."
  value       = { for k, v in aws_s3_bucket.s3_buckets : k => v.arn }
}

output "processor_service_role_arn" {
  description = "ARN for role to use for the processor service"
  value       = length(aws_iam_role.processor_service) > 0 ? aws_iam_role.processor_service[0].arn : null
}

output "processor_service_role_name" {
  description = "Name of the role to use for the processor service, for attaching environment-specific policies"
  value       = length(aws_iam_role.processor_service) > 0 ? aws_iam_role.processor_service[0].name : null
}

output "waf_metric_name" {
  description = "WebACL visibility metric name; distinct from the ACL resource name used by NOFO rule metric queries."
  value       = local.has_public_alb ? aws_wafv2_web_acl.waf[0].visibility_config[0].metric_name : null
}

output "waf_web_acl_name" {
  description = "Web ACL resource name used by the published NOFO WAF rule metric WebACL dimension."
  value       = local.has_public_alb ? aws_wafv2_web_acl.waf[0].name : null
}

output "scheduled_job_state_machine_arns" {
  description = "Map of scheduled job name to its Step Functions state machine ARN."
  value       = { for job_name, state_machine in aws_sfn_state_machine.scheduled_jobs : job_name => state_machine.arn }
}
