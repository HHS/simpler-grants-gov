<?php

namespace SimplerGrants\Cms\Database;

use Aws\Credentials\CredentialProvider;
use Aws\Rds\AuthTokenGenerator;

/**
 * Provides the IAM auth token Drupal uses as its Aurora password in AWS.
 *
 * Tokens are valid for 15 minutes and are only checked when a connection
 * opens, so each one is cached in APCu for 10 minutes when APCu is enabled.
 */
final class RdsIamPassword {

  private const CACHE_SECONDS = 600;

  public function __construct(
    private readonly AuthTokenGenerator $generator,
    private readonly string $region,
    private readonly bool $useApcu,
  ) {}

  /**
   * Creates an instance using the ECS task role's credentials.
   */
  public static function fromEnvironment(): self {
    return new self(
      new AuthTokenGenerator(CredentialProvider::defaultProvider()),
      getenv('AWS_REGION') ?: getenv('AWS_DEFAULT_REGION') ?: 'us-east-1',
      function_exists('apcu_enabled') && apcu_enabled(),
    );
  }

  /**
   * Returns a token for logging in to the database as the given user.
   */
  public function get(string $host, string $port, string $username): string {
    $cache_key = "rds-auth-token:$host:$port:$username";
    if ($this->useApcu) {
      $token = apcu_fetch($cache_key);
      if (is_string($token)) {
        return $token;
      }
    }

    $token = $this->generator->createToken("$host:$port", $this->region, $username);
    if ($this->useApcu) {
      apcu_store($cache_key, $token, self::CACHE_SECONDS);
    }
    return $token;
  }

}
