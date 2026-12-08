<?php

namespace SimplerGrants\Cms\Tests\Unit;

use Aws\Rds\AuthTokenGenerator;
use PHPUnit\Framework\TestCase;
use SimplerGrants\Cms\Database\RdsIamPassword;

/**
 * Tests the IAM auth token Drupal uses as its Aurora password in AWS.
 */
final class RdsIamPasswordTest extends TestCase {

  /**
   * {@inheritdoc}
   */
  protected function setUp(): void {
    if (function_exists('apcu_clear_cache')) {
      apcu_clear_cache();
    }
  }

  /**
   * Tests that the token is for the database endpoint, user and region.
   */
  public function testRequestsTokenForTheDatabaseEndpointUserAndRegion(): void {
    $generator = $this->createMock(AuthTokenGenerator::class);
    $generator->expects($this->once())
      ->method('createToken')
      ->with('db.example:5432', 'us-east-1', 'migrator')
      ->willReturn('token-1');

    $password = new RdsIamPassword($generator, 'us-east-1', FALSE);

    $this->assertSame('token-1', $password->get('db.example', '5432', 'migrator'));
  }

  /**
   * Tests that a cached token is reused when APCu is enabled.
   */
  public function testReusesCachedTokenWhenApcuIsEnabled(): void {
    if (!function_exists('apcu_enabled') || !apcu_enabled()) {
      $this->markTestSkipped('APCu is not enabled for the CLI.');
    }
    $generator = $this->createMock(AuthTokenGenerator::class);
    $generator->expects($this->once())->method('createToken')->willReturn('token-1');

    $password = new RdsIamPassword($generator, 'us-east-1', TRUE);
    $password->get('db.example', '5432', 'migrator');

    $this->assertSame('token-1', $password->get('db.example', '5432', 'migrator'));
  }

  /**
   * Tests that a new token is generated each time without a cache.
   */
  public function testGeneratesTokenEachTimeWithoutCache(): void {
    $generator = $this->createMock(AuthTokenGenerator::class);
    $generator->expects($this->exactly(2))
      ->method('createToken')
      ->willReturnOnConsecutiveCalls('token-1', 'token-2');

    $password = new RdsIamPassword($generator, 'us-east-1', FALSE);
    $password->get('db.example', '5432', 'migrator');

    $this->assertSame('token-2', $password->get('db.example', '5432', 'migrator'));
  }

}
