locals {
  database_config = {
    region                      = var.default_region
    cluster_name                = "${var.app_name}-${var.environment}"
    app_username                = "app"
    migrator_username           = "migrator"
    schema_name                 = "app"
    instance_count              = var.database_instance_count
    max_capacity                = var.database_max_capacity
    min_capacity                = var.database_min_capacity
    engine_version              = var.database_engine_version
    app_access_policy_name      = "${var.app_name}-${var.environment}-app-access"
    migrator_access_policy_name = "${var.app_name}-${var.environment}-migrator-access"
    enable_http_endpoint        = false
    newrelic_entity_guid        = null

    # Drupal 11 requires pg_trgm. Installing it needs CREATE on the database,
    # which the role manager doesn't grant to the app or migrator users.
    superuser_extensions = { pg_trgm = true }
  }
}
