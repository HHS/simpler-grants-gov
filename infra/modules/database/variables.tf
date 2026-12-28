variable "environment_name" {
  type        = string
  description = "name of the application environment"
}

variable "app_access_policy_name" {
  description = "name of the IAM policy to create that will provide the service the ability to connect to the database as a user that will have read/write access."
  type        = string
}

variable "app_username" {
  description = "name of the database user to create that will be for the application."
  type        = string
}

variable "aws_services_security_group_id" {
  type        = string
  description = "Security group ID for VPC endpoints that access AWS Services"
}

variable "database_name" {
  description = "the name of the Postgres database. Defaults to 'app'."
  default     = "app"
  validation {
    condition     = can(regex("^[_\\da-z]+$", var.database_name))
    error_message = "use only lower case letters, numbers, and underscores (no dashes)"
  }
}

variable "instance_count" {
  description = "Number of instances in the cluster. Defaults to 1 (writer only). Use 2+ for production."
  type        = number
  default     = 1
  validation {
    condition     = var.instance_count >= 1
    error_message = "The instance_count must be at least 1."
  }
}

variable "max_capacity" {
  description = "Maximum capacity of the Aurora Serverless v2 cluster"
  type        = number
  default     = 2.0
}

variable "min_capacity" {
  description = "Minimum capacity of the Aurora Serverless v2 cluster"
  type        = number
  default     = 0.5
}

variable "enable_http_endpoint" {
  description = "Enable HTTP endpoint (data API). Enables the Query Editor in the AWS Console."
  type        = bool
  default     = false
}

variable "database_subnet_group_name" {
  type        = string
  description = "Name of database subnet group"
}

variable "migrator_access_policy_name" {
  description = "name of the IAM policy to create that will provide the migration task the ability to connect to the database as a user that will have read/write access."
  type        = string
}

variable "migrator_username" {
  description = "name of the database user to create that will be for the role that will run database migrations."
  type        = string
}

variable "name" {
  description = "name of the database cluster. Note that this is not the name of the Postgres database itself, but the name of the cluster in RDS. The name of the Postgres database is set in module and defaults to 'app'."
  type        = string
  validation {
    condition     = can(regex("^[-_\\da-z]+$", var.name))
    error_message = "use only lower case letters, numbers, dashes, and underscores"
  }
}

variable "port" {
  description = "value of the port on which the database accepts connections. Defaults to 5432."
  default     = 5432
}

variable "private_subnet_ids" {
  type        = list(any)
  description = "list of private subnet IDs to put the role provisioner and role checker lambda functions in"
}

variable "schema_name" {
  description = "name of the Postgres schema to create that will be the schema the application will use (rather than using the public schema)"
  type        = string
}

variable "grants_gov_oracle_cidr_block" {
  type        = string
  description = "Grants.gov Oracle network allowed to reach the database on port 1521. Null opens no Oracle access."
  default     = null
}

variable "vpc_id" {
  type        = string
  description = "Uniquely identifies the VPC."
}

variable "engine_version" {
  type        = string
  description = "Postgres database engine version"
  default     = "17.5"
}

variable "newrelic_entity_guid" {
  type        = string
  description = "New Relic entity GUID for the RDS cluster, used to correlate logs with the infrastructure entity in New Relic."
  default     = null
}

variable "snapshot_identifier" {
  type        = string
  description = "Snapshot ARN or ID to restore the cluster from. Triggers a cluster replacement when passed with -replace. Ignored on subsequent applies via ignore_changes."
  default     = null
}

variable "deletion_protection" {
  type        = bool
  description = "Whether to enable deletion protection on the cluster and backup vault. Set to false for environments that need automated teardown."
  default     = true
}

variable "snapshot_share_account_ids" {
  type        = list(string)
  description = <<-EOT
    AWS account ids allowed to decrypt this cluster's storage KMS key, so that
    snapshots of this cluster can be shared with — and restored into — those
    accounts. Used by the cross-environment DB restore workflow to seed one
    environment from another.

    Only needed for environments in their own AWS account (the infra-* set).
    Environments that share an account restore from each other without any
    cross-account grant, so they leave this empty.

    Grants kms:Decrypt / kms:DescribeKey / kms:CreateGrant to the listed
    accounts. Sharing an encrypted snapshot is not sufficient on its own:
    without access to the key, RestoreDBClusterFromSnapshot fails in the
    target account.

    Leave empty (the default) to keep the key private to this account, which
    also preserves the AWS default key policy.
  EOT
  default     = []
}
