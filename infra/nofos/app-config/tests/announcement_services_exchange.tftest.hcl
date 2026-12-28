mock_provider "external" {
  mock_data "external" {
    defaults = {
      result = { "simpler-grants-gov" = "123456789012" }
    }
  }
}

variables {
  app_name       = "nofos"
  default_region = "us-east-1"
  network_name   = "infra-dev-simpler-grants"
  project_name   = "simpler-grants"
}

run "reject_verification_in_prod" {
  command = plan
  module { source = "./env-config" }
  variables {
    environment                    = "prod"
    announcement_services_exchange = { verify_incoming_object = true }
  }
  expect_failures = [var.announcement_services_exchange]
}

run "reject_verification_with_full_exchange" {
  command = plan
  module { source = "./env-config" }
  variables {
    environment                    = "infra-dev"
    announcement_services_exchange = { verify_incoming_object = true, bucket_name = "example" }
  }
  expect_failures = [var.announcement_services_exchange]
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
  assert {
    condition = alltrue([
      for name, config in output.environment_configs :
      try(!config.announcement_services_exchange.verify_incoming_object, true) ||
      (name == "infra-dev" && try(config.announcement_services_exchange.bucket_name == null, false))
    ])
    error_message = "Only infra-dev may opt in to single-object verification, never with full exchange permissions."
  }
}
