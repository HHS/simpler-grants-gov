<?php

/**
 * @file
 * Drupal settings for the Simpler.Grants.gov CMS.
 *
 * Every environment-specific value comes from an environment variable so the
 * same image runs locally, in CI and in each AWS environment. Local values
 * live in cms/.env.development. See default.settings.php for every available setting.
 */

use Aws\Credentials\CredentialProvider;
use Aws\Rds\AuthTokenGenerator;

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
// a password. ECS provides the task role's credentials through the container
// credentials endpoint. Tokens are valid for 15 minutes and are only checked
// when a connection opens, so each one is cached in APCu for 10 minutes.
if ($databases['default']['default']['password'] === '' && getenv('AWS_CONTAINER_CREDENTIALS_RELATIVE_URI')) {
  $database = $databases['default']['default'];
  $cache_key = "rds-auth-token:{$database['host']}:{$database['port']}:{$database['username']}";
  $use_apcu = function_exists('apcu_enabled') && apcu_enabled();
  $token = $use_apcu ? apcu_fetch($cache_key) : FALSE;
  if (!is_string($token)) {
    $generator = new AuthTokenGenerator(CredentialProvider::defaultProvider());
    $token = $generator->createToken(
      "{$database['host']}:{$database['port']}",
      getenv('AWS_REGION') ?: getenv('AWS_DEFAULT_REGION') ?: 'us-east-1',
      $database['username'],
    );
    if ($use_apcu) {
      apcu_store($cache_key, $token, 600);
    }
  }
  $databases['default']['default']['password'] = $token;
  unset($database, $cache_key, $use_apcu, $token, $generator);
}

$settings['hash_salt'] = getenv('DRUPAL_HASH_SALT') ?: '';

// Relative to the web root, so this resolves to cms/config/sync.
$settings['config_sync_directory'] = '../config/sync';

// Comma-separated regular expressions, e.g. "^localhost$,^cms\.example\.gov$".
$trusted_host_patterns = getenv('DRUPAL_TRUSTED_HOST_PATTERNS');
if ($trusted_host_patterns) {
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
