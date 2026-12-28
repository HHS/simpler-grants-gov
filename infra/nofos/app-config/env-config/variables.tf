variable "app_name" {
  type = string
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

variable "has_database" {
  type    = bool
  default = true
}

variable "has_incident_management_service" {
  type    = bool
  default = false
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
  default = 2048
}

variable "service_desired_instance_count" {
  type    = number
  default = 1
}

variable "service_scaling_max_capacity" {
  type    = number
  default = 2
}

variable "service_memory" {
  type    = number
  default = 4096
}

variable "service_override_extra_environment_variables" {
  type        = map(string)
  description = <<EOT
    Map that overrides the default extra environment variables defined in environment-variables.tf.
    Map from environment variable name to environment variable value
  EOT
  default     = {}
}

# Database variables

variable "database_instance_count" {
  description = "Number of database instances. Should be 2+ for production environments."
  type        = number
  default     = 1
}

variable "database_max_capacity" {
  description = "Maximum capacity of the Aurora Serverless v2 cluster"
  type        = number
  default     = 1
}

variable "database_min_capacity" {
  description = "Minimum capacity of the Aurora Serverless v2 cluster"
  type        = number
  default     = 1
}

variable "database_engine_version" {
  type        = string
  description = "Postgres database engine version"
  default     = "17.5"
}

variable "database_newrelic_entity_guid" {
  type        = string
  description = "New Relic entity GUID for the RDS cluster, used to correlate logs with the infrastructure entity in New Relic."
  default     = null
}

variable "enable_pdf_readability_monitoring" {
  type        = bool
  default     = false
  description = "Opt in to the NOFO pilot dashboard and alarms for this environment."
}

variable "monitoring_email_alert_recipients" {
  type        = set(string)
  default     = []
  description = "Explicit operational alert recipients; SNS email subscriptions require recipient confirmation."
}

variable "monitoring_email_alert_recipient_parameter_name" {
  type        = string
  default     = null
  description = "Optional SecureString SSM parameter for a private monitoring email recipient; no address is committed to the repository."
}

variable "pdf_readability_alarm_actions_enabled" {
  type        = bool
  default     = false
  description = "Enable pilot notifications after agreement on recipients and delivery verification."
}

variable "bot_protection_waf" {
  description = "Per-IP page limit over 60s and optional all-request limit over 10m. Null disables. Blocking requires an explicit opt-in."
  type = object({
    action                   = optional(string, "count")
    page_rate_limit_per_ip   = number
    volume_action            = optional(string, "count")
    volume_rate_limit_per_ip = optional(number)
  })
  default = null

  validation {
    condition = var.bot_protection_waf == null ? true : alltrue([
      contains(["count", "block"], var.bot_protection_waf.action),
      contains(["count", "block"], var.bot_protection_waf.volume_action),
    ])
    error_message = "The page and volume rate actions must be count or block."
  }
}

variable "pdf_readability_waf" {
  description = "Opt-in NOFO PDF pilot controls. Null preserves existing WAF rules; Count observes without blocking."
  type = object({
    rate_limit      = optional(number, 10)
    rate_action     = optional(string, "count")
    emergency_block = optional(bool, false)
  })
  default = null
}

variable "announcement_services_exchange" {
  description = <<-EOT
    Opt-in machine role for NOFO Builder's automated Word retrieval from the
    Announcement Services (AS) exchange bucket, which GrantSolutions owns in its
    own AWS account. Null creates no role. An empty object creates the role with
    no S3 access, so its ARN can be shared for GrantSolutions' bucket approval
    before the bucket details are agreed. Setting bucket_name grants access to
    the exchange folders under prefix: list and read incoming/, write processed/
    and failed/, and delete from incoming/. Set kms_key_arn if the bucket uses
    SSE-KMS. For a DEV read-only proof instead of that wider exchange, set
    verify_incoming_object only. No SSE-KMS access is granted for the proof.
  EOT
  type = object({
    bucket_name            = optional(string)
    prefix                 = optional(string, "")
    kms_key_arn            = optional(string)
    verify_incoming_object = optional(bool, false)
  })
  default = null

  validation {
    condition = try(!var.announcement_services_exchange.verify_incoming_object || (
      var.environment == "infra-dev" &&
      var.announcement_services_exchange.bucket_name == null &&
      var.announcement_services_exchange.kms_key_arn == null &&
      var.announcement_services_exchange.prefix == ""
    ), true)
    error_message = "Single-object verification is for infra-dev only, without full exchange access."
  }
}
