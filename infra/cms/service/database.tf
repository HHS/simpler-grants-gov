module "database" {
  source = "../../modules/database/data"
  name   = local.environment_config.database_config.cluster_name
}

locals {
  # Drupal creates tables while it runs (cache bins on first use, module installs
  # from the admin UI), so it connects as the migrator user, which owns the
  # schema. The app user can't create tables. The service's task role gets the
  # migrator's login policy through extra_policies in main.tf. See
  # https://github.com/HHS/simpler-grants-gov/issues/12863
  db_vars = {
    security_group_ids = module.database.security_group_ids
    # Required by db_vars. Drupal doesn't use the app user's login.
    app_access_policy_arn      = module.database.app_access_policy_arn
    migrator_access_policy_arn = module.database.migrator_access_policy_arn
    connection_info = {
      host        = module.database.host
      port        = module.database.port
      user        = module.database.migrator_username
      db_name     = module.database.db_name
      schema_name = module.database.schema_name
    }
  }
}
