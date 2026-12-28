mock_provider "external" {
  mock_data "external" {
    defaults = {
      result = { "simpler-grants-gov" = "123456789012" }
    }
  }
}

run "only_dev_and_prod_get_the_as_retrieval_role" {
  command = plan

  assert {
    condition = alltrue([
      for name, config in output.environment_configs :
      (config.announcement_services_exchange != null) == contains(["infra-dev", "prod"], name)
    ])
    error_message = "Only infra-dev (NB DEV) and prod should have an Announcement Services retrieval role."
  }
}
