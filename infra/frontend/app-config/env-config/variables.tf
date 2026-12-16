variable "app_name" {
  type = string
}

variable "bot_protection_waf" {
  # Page/surge limits are per 60s (2026-11-20 attack 3350/min); volume is per 10m (gateway peak ~230, 2026-12-15 pacer ~4900).
  description = "Scraper/bot WAF controls for all frontend envs; null disables, action count observes without blocking."
  type = object({
    action                   = optional(string, "count")
    page_rate_limit_per_ip   = optional(number, 600)
    opportunity_surge_limit  = optional(number, 2000)
    volume_action            = optional(string, "count")
    volume_rate_limit_per_ip = optional(number)
  })
  default = {
    action                   = "block"
    page_rate_limit_per_ip   = 600
    opportunity_surge_limit  = 2000
    volume_action            = "block"
    volume_rate_limit_per_ip = 3000
  }
}

variable "certificate_arn" {
  type        = string
  description = "The ARN of the certificate to use for the application"
  default     = null
}

variable "default_region" {
  description = "default region for the project"
  type        = string
}

variable "domain_name" {
  type        = string
  description = "The fully qualified domain name for the application"
  default     = null
}

variable "enable_command_execution" {
  type        = bool
  description = "Enables the ability to manually execute commands on running service containers using AWS ECS Exec"
  default     = false
}

variable "enable_https" {
  type        = bool
  description = "Whether to enable HTTPS for the application"
  default     = false
}

variable "enable_cdn_alias" {
  type        = bool
  description = <<EOT
    temp for environment migrations
  EOT
  default     = true
}

variable "enable_identity_provider" {
  type        = bool
  description = "Enables identity provider"
  default     = false
}

variable "enable_notifications" {
  type        = bool
  description = "Enables notifications"
  default     = false
}

variable "environment" {
  description = "name of the application environment (e.g. dev, staging, prod)"
  type        = string
}

variable "app_environment_name" {
  description = "environment name the app sees in its ENVIRONMENT variable and New Relic labels; defaults to var.environment"
  type        = string
  default     = null
}

variable "extra_identity_provider_callback_urls" {
  type        = list(string)
  description = "List of additional URLs that the identity provider will redirect the user to after a successful sign-in. Used for local development."
  default     = []
}

variable "extra_identity_provider_logout_urls" {
  type        = list(string)
  description = "List of additional URLs that the identity provider will redirect the user to after signing out. Used for local development."
  default     = []
}

variable "feature_flag_overrides" {
  type        = map(string)
  description = "Map of overrides for feature flags"
  default     = {}
  validation {
    condition     = length(setsubtract(keys(var.feature_flag_overrides), keys(local.feature_flag_defaults))) == 0
    error_message = "All features in feature_flag_overrides must be declared in feature_flag_defaults."
  }
}

variable "has_database" {
  type = bool
}

variable "has_incident_management_service" {
  type = bool
}

variable "instance_cpu" {
  description = "CPU units for the ECS container instances"
  type        = number
  default     = 256
}

variable "instance_memory" {
  description = "Memory in MiB for the ECS container instances"
  type        = number
  default     = 512
}

variable "network_name" {
  description = "Human readable identifier of the network / VPC"
  type        = string
}

variable "project_name" {
  type = string
}

variable "service_cpu" {
  type    = number
  default = 256
}

variable "service_memory" {
  type    = number
  default = 512
}

variable "service_desired_instance_count" {
  type    = number
  default = 1
}

variable "instance_desired_instance_count" {
  type    = number
  default = 1
}

variable "instance_scaling_min_capacity" {
  type    = number
  default = 1
}

variable "instance_scaling_max_capacity" {
  type    = number
  default = 5
}

variable "service_override_extra_environment_variables" {
  type        = map(string)
  description = <<EOT
    Map that overrides the default extra environment variables defined in environment-variables.tf.
    Map from environment variable name to environment variable value
  EOT
  default     = {}
}

variable "service_newrelic_entity_guid" {
  type        = string
  description = "New Relic entity GUID for the primary ALB, used to correlate logs with the infrastructure entity in New Relic."
  default     = null
}

variable "service_host_newrelic_entity_guid" {
  type        = string
  description = "New Relic entity GUID for the ECS service host, used to correlate container logs with the infrastructure entity in New Relic."
  default     = null
}
