<?php

/**
 * @file
 * Drupal settings for the Simpler.Grants.gov CMS.
 *
 * Every environment-specific value comes from an environment variable so the
 * same image runs locally, in CI and in each AWS environment. Local values
 * live in cms/.env.development. See default.settings.php for every available
 * setting.
 */

use SimplerGrants\Cms\Database\RdsIamPassword;

$databases['default']['default'] = [
  'driver' => 'pgsql',
  'namespace' => 'Drupal\\pgsql\\Driver\\Database\\pgsql',
  'autoload' => 'core/modules/pgsql/src/Driver/Database/pgsql/',
  'host' => getenv('DB_HOST') ?: 'localhost',
  'port' => getenv('DB_PORT') ?: '5432',
  'database' => getenv('DB_NAME') ?: 'drupal',
  'username' => getenv('DB_USER') ?: 'drupal',
  'password' => getenv('DB_PASSWORD') ?: '',
  // Drupal's pgsql driver assumes the public schema unless this is set, even
  // when the database's search_path points somewhere else.
  'schema' => getenv('DB_SCHEMA') ?: 'public',
  'prefix' => '',
];

// In AWS, Drupal logs in to Aurora with a short-lived IAM auth token instead of
// a password. The service sets DB_AUTH=iam along with PGSSLMODE=verify-full,
// since IAM auth requires TLS.
if (getenv('DB_AUTH') === 'iam') {
  $databases['default']['default']['password'] = RdsIamPassword::fromEnvironment()->get(
    $databases['default']['default']['host'],
    $databases['default']['default']['port'],
    $databases['default']['default']['username'],
  );
}

$settings['hash_salt'] = getenv('DRUPAL_HASH_SALT') ?: '';

// Relative to the web root, so this resolves to cms/config/sync.
$settings['config_sync_directory'] = '../config/sync';

// Comma-separated regular expressions, e.g. "^localhost$,^cms\.example\.gov$".
//
// /health skips the check. The load balancer's health check sends the task's
// IP address as the Host header and the container's health check sends
// localhost, and neither matches the CMS domain. /health only reports whether
// the database answers, so it never builds a link from the Host header.
$trusted_host_patterns = getenv('DRUPAL_TRUSTED_HOST_PATTERNS');
$is_health_check = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH) === '/health';
if ($trusted_host_patterns && !$is_health_check) {
  $settings['trusted_host_patterns'] = array_map('trim', explode(',', $trusted_host_patterns));
}

// Only /tmp is writable in the release image. Compiled Twig templates and
// temporary files go there. Public files move to S3 when the CMS is deployed.
$settings['file_public_path'] = getenv('DRUPAL_FILE_PUBLIC_PATH') ?: 'sites/default/files';
$settings['file_temp_path'] = '/tmp';
$settings['php_storage']['default']['directory'] = '/tmp/drupal-php';

// File permissions are managed by the container image, not by Drupal.
$settings['skip_permissions_hardening'] = TRUE;

$settings['update_free_access'] = FALSE;
$settings['entity_update_batch_size'] = 50;
$settings['entity_update_backup'] = TRUE;
$settings['file_scan_ignore_directories'] = [
  'node_modules',
  'bower_components',
];

// Optional, git-ignored overrides for an individual developer's machine.
if (file_exists($app_root . '/' . $site_path . '/settings.local.php')) {
  include $app_root . '/' . $site_path . '/settings.local.php';
}
