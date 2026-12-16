output "application_log_group" {
  value = module.service.application_log_group
}

output "application_log_stream_prefix" {
  value = module.service.application_log_stream_prefix
}

output "migrator_role_arn" {
  value = module.service.migrator_role_arn
}

output "api_key_backfill_role_arn" {
  value = module.service.api_key_backfill_role_arn
}

output "service_cluster_name" {
  value = module.service.cluster_name
}

output "service_endpoint" {
  description = "The public endpoint for the service."
  value       = module.service.public_endpoint
}


output "cdn_endpoint" {
  description = "The public-files CloudFront distribution's own *.cloudfront.net domain name."
  value       = module.service.cdn_endpoint
}

output "cdn_distribution_id" {
  description = "The public-files CloudFront distribution's ID."
  value       = module.service.cdn_distribution_id
}

output "cdn_aliases" {
  description = "Alternate domain names attached to the public-files CloudFront distribution."
  value       = module.service.cdn_aliases
}

output "service_name" {
  value = local.service_config.service_name
}
