# Source IPs blocked at every public ALB and API Gateway stage. Keep one list per notice so expired ones drop out cleanly.
locals {
  # HHS CSIRC Emergency Enterprise Block Notification 202611301100-A (ARTEX IOCs), 2026-11-30; CSIRC expects a 30-day block.
  csirc_202611301100_a = [
    "37.123.196.201/32",
    "62.60.226.185/32",
    "134.122.203.148/32",
    "64.90.7.21/32",
    "103.183.2.179/32",
    "154.219.98.250/32",
    "118.145.224.249/32",
    "209.99.190.88/32",
    "45.199.130.250/32",
    "151.247.210.210/32",
    "202.95.19.144/32",
    "43.142.174.219/32",
    "103.183.2.182/32",
    "186.241.107.35/32",
    "85.239.144.84/32",
    "27.124.12.165/32",
    "91.224.92.84/32",
    "43.130.36.60/32",
    "186.240.203.122/32",
    "118.107.16.89/32",
    "161.120.216.156/32",
    "142.86.110.154/32",
    "43.167.127.87/32",
    "161.120.214.105/32",
    "43.166.204.82/32",
    "43.157.38.193/32",
    "43.167.39.9/32",
    "64.90.11.174/32",
    "185.106.123.8/32",
    "43.167.83.140/32",
    "43.132.121.4/32",
    "43.166.169.103/32",
    "43.153.2.93/32",
    "121.127.232.192/32",
    "119.28.202.183/32",
    "192.253.225.239/32",
    "43.157.139.156/32",
    "42.194.173.101/32",
    "43.166.225.27/32",
    "43.173.111.139/32",
    "142.86.90.10/32",
    "152.175.227.15/32",
    "43.226.17.37/32",
    "101.42.31.107/32",
    "185.243.42.73/32",
    "43.226.17.28/32",
    "43.166.207.154/32",
    "42.193.183.248/32",
    "45.200.14.244/32",
    "124.156.223.118/32",
    "43.166.76.53/32",
    "130.94.41.108/32",
    "103.149.93.192/32",
    "185.221.22.45/32",
    "156.238.249.101/32",
    "43.226.17.49/32",
    "82.158.89.78/32",
    "157.119.103.252/32",
    "43.155.205.191/32",
    "43.172.9.44/32",
    "170.205.28.159/32",
    "167.254.242.38/32",
    "38.45.120.179/32",
    "170.106.161.151/32",
    "43.157.176.110/32",
    "185.189.45.75/32",
    "177.122.64.32/32",
    "43.157.22.169/32",
    "43.155.231.166/32",
    "43.153.170.206/32",
    "101.33.116.218/32",
    "43.166.42.115/32",
    "142.86.119.66/32",
    "162.62.219.63/32",
    "43.166.217.125/32",
    "43.129.80.36/32",
    "143.203.219.34/32",
    "43.162.210.16/32",
    "43.132.178.24/32",
    "43.155.209.176/32",
    "43.155.138.12/32",
    "154.94.236.28/32",
    "43.157.50.6/32",
    "43.167.42.151/32",
    "142.86.119.208/32",
    "43.173.22.27/32",
    "161.120.214.246/32",
    "43.173.36.95/32",
    "43.157.113.254/32",
    "45.197.20.35/32",
    "45.197.4.69/32",
    "45.197.4.77/32",
    "45.197.4.85/32",
    "45.197.4.121/32",
    "45.197.4.129/32",
    "45.197.4.131/32",
    "45.197.4.134/32",
    "45.197.4.137/32",
    "45.197.4.138/32",
  ]

  waf_blocked_ipv4_cidrs = distinct(concat(
    local.csirc_202611301100_a,
  ))
}

resource "aws_wafv2_ip_set" "blocked_ips" {
  count              = local.has_public_alb || var.enable_api_gateway ? 1 : 0
  name               = "${var.service_name}-blocked-ips"
  description        = "Threat-intel source IPs blocked per HHS CSIRC enterprise block notifications"
  scope              = "REGIONAL"
  ip_address_version = "IPV4"
  addresses          = local.waf_blocked_ipv4_cidrs
}

# Secure-mode API Gateway reaches the internal ALB over a VPC link, bypassing the public ALB's WAF; block at the stage instead.
resource "aws_wafv2_web_acl" "api_gateway_ip_block" {
  # checkov:skip=CKV_AWS_192:IP block only; managed rule groups stay on the ALB WAF to avoid double evaluation
  count = var.enable_api_gateway ? 1 : 0
  name  = "${var.service_name}-api-gateway-ip-block"
  scope = "REGIONAL"

  default_action {
    allow {}
  }

  rule {
    name     = "Block-ThreatIntelIPs"
    priority = 0

    action {
      block {}
    }

    statement {
      or_statement {
        statement {
          ip_set_reference_statement {
            arn = aws_wafv2_ip_set.blocked_ips[0].arn
          }
        }
        statement {
          ip_set_reference_statement {
            arn = aws_wafv2_ip_set.blocked_ips[0].arn
            ip_set_forwarded_ip_config {
              header_name       = "X-Forwarded-For"
              fallback_behavior = "NO_MATCH"
              position          = "ANY"
            }
          }
        }
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "Block-ThreatIntelIPs"
      sampled_requests_enabled   = true
    }
  }

  visibility_config {
    cloudwatch_metrics_enabled = true
    metric_name                = "${var.service_name}-api-gateway-ip-block"
    sampled_requests_enabled   = true
  }
}

resource "aws_cloudwatch_log_group" "api_gateway_waf" {
  # checkov:skip=CKV_AWS_158:Matches the ALB WAF log group, which also has no CMK
  count             = var.enable_api_gateway ? 1 : 0
  name              = "aws-waf-logs-wafv2-web-acl-${var.service_name}-api-gateway"
  retention_in_days = 1827 # 5 years
}

resource "aws_wafv2_web_acl_logging_configuration" "api_gateway_waf" {
  count                   = var.enable_api_gateway ? 1 : 0
  log_destination_configs = [aws_cloudwatch_log_group.api_gateway_waf[0].arn]
  resource_arn            = aws_wafv2_web_acl.api_gateway_ip_block[0].arn
}

resource "aws_wafv2_web_acl_association" "api_gateway_stage" {
  count        = var.enable_api_gateway ? 1 : 0
  resource_arn = aws_api_gateway_stage.api_v1_stage[0].arn
  web_acl_arn  = aws_wafv2_web_acl.api_gateway_ip_block[0].arn
}
