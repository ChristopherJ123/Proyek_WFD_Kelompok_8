<?php

use Behat\Config\Config;
use Behat\Config\Profile;
use Behat\Config\Suite;
use PHPUnit\TextUI\Configuration\Builder;
use Tests\BDD\VotingContext;

// Laravel resets PHPUnit's error handler at teardown, even under Behat.
(new Builder())->build(['phpunit', '--no-configuration']);

// Behat runs outside PHPUnit, so phpunit.xml does not supply these settings.
foreach ([
    'APP_ENV' => 'testing',
    'APP_CONFIG_CACHE' => 'bootstrap/cache/behat-'.getmypid().'.php',
    'APP_KEY' => 'base64:'.base64_encode(random_bytes(32)),
    'DB_CONNECTION' => 'sqlite',
    'DB_DATABASE' => ':memory:',
    'DB_URL' => '',
    'SESSION_DRIVER' => 'array',
    'CACHE_STORE' => 'array',
    'MAIL_MAILER' => 'array',
    'QUEUE_CONNECTION' => 'sync',
    'BCRYPT_ROUNDS' => '4',
] as $key => $value) {
    $_SERVER[$key] = $_ENV[$key] = $value;
}

$suite = (new Suite('voting'))
    ->withPaths(__DIR__.'/features/voting.feature')
    ->withContexts(VotingContext::class);

return (new Config())->withProfile((new Profile('default'))->withSuite($suite));
