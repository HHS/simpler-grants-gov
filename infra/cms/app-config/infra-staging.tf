# CMS for the infra-staging environment (AWS account 317380566348, network
# "infra-staging"), which replaced the original staging environment.
module "infra_staging_config" {
  source         = "./env-config"
  project_name   = local.project_name
  app_name       = local.app_name
  default_region = module.project_config.default_region
  environment    = "infra-staging"
  network_name   = "infra-staging"

  # Resolves only inside the infra-staging VPC, including for VPN users.
  domain_name  = "cms.staging.simpler.grants.gov"
  enable_https = true

  vpn_client_cidr_block            = "172.16.0.0/22"
  vpn_server_certificate_domain    = "vpn-server.cms.staging.simpler.grants.gov"
  vpn_client_ca_certificate_domain = "vpn-client-ca.cms.staging.simpler.grants.gov"
}
