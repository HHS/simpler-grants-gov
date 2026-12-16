module "prod_config" {
  source                          = "./env-config"
  project_name                    = local.project_name
  app_name                        = local.app_name
  default_region                  = module.project_config.default_region
  environment                     = "prod"
  network_name                    = "prod"
  domain_name                     = "nofos.simpler.grants.gov"
  enable_https                    = true
  has_database                    = local.has_database
  has_incident_management_service = local.has_incident_management_service
  enable_identity_provider        = local.enable_identity_provider
  enable_notifications            = local.enable_notifications

  database_newrelic_entity_guid = "NTI0OTgwOXxJTkZSQXxOQXwtOTQyOTAzMTEwMjE3MDQ5NTc5"
  database_min_capacity         = 1
  database_max_capacity         = 1
  database_instance_count       = 1

  # Match the frontend page limit without enabling its opportunity challenge.
  # Volume limit is ~5x the busiest legitimate IP (561 per 10m, 30d to 2026-12-16).
  bot_protection_waf = {
    action                   = "block"
    page_rate_limit_per_ip   = 600
    volume_action            = "block"
    volume_rate_limit_per_ip = 3000
  }

  # Production ALARM and OK receipt confirmed in run 41925215071.
  # The WAF rules observe all checker requests, signed in or not.
  enable_pdf_readability_monitoring               = true
  monitoring_email_alert_recipient_parameter_name = "/nofos/prod/monitoring/alert-email"
  pdf_readability_alarm_actions_enabled           = true
  pdf_readability_waf = {
    rate_limit      = 30
    rate_action     = "block"
    emergency_block = false
  }

  service_override_extra_environment_variables = {
    AUTHENTICATED_PDF_READABILITY_ATTEMPT_RECORDING_ENABLED = "true"
  }

  # Machine role for automated AS Word retrieval (#13590). Bucket, prefix and
  # KMS key are added once agreed with GrantSolutions.
  announcement_services_exchange = {}
}
