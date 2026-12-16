mock_provider "external" {
  mock_data "external" {
    defaults = {
      result = { "simpler-grants-gov" = "123456789012" }
    }
  }
}

run "only_prod_enforces_calculator_upload_rate" {
  command = plan

  assert {
    condition = alltrue([
      for name, config in output.environment_configs : contains(["infra-dev", "prod"], name) ? (
        config.service_config.pdf_readability_waf.rate_limit == (name == "prod" ? 30 : 10) &&
        config.service_config.pdf_readability_waf.rate_action == (name == "prod" ? "block" : "count") &&
        !config.service_config.pdf_readability_waf.emergency_block
      ) : config.service_config.pdf_readability_waf == null
    ])
    error_message = "Only prod may block uploads at 30 requests per window. Dev stays in Count at 10, emergency blocking stays off, and other environments stay opted out."
  }
}

run "only_prod_blocks_excess_page_traffic" {
  command = plan

  assert {
    condition = alltrue([
      for name, config in output.environment_configs : name == "prod" ? (
        config.service_config.bot_protection_waf.action == "block" &&
        config.service_config.bot_protection_waf.page_rate_limit_per_ip == 600 &&
        config.service_config.bot_protection_waf.volume_action == "block" &&
        config.service_config.bot_protection_waf.volume_rate_limit_per_ip == 3000 &&
        !config.service_config.bot_protection_waf.enable_opportunity_surge &&
        !config.service_config.bot_protection_waf.sample_page_requests
      ) : config.service_config.bot_protection_waf == null
    ])
    error_message = "Only production should block excess page and per-IP volume traffic, without sampling requests or challenging opportunity pages."
  }
}
