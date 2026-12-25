<?php

namespace Tests\BDD;

use Illuminate\Foundation\Testing\RefreshDatabase;
use RuntimeException;
use Tests\TestCase;

final class LaravelEnvironment extends TestCase
{
    use RefreshDatabase;

    public function startScenario(): void
    {
        $this->setUp();
    }

    protected function beforeRefreshingDatabase(): void
    {
        // Abort before RefreshDatabase can run migrations on a development database.
        if (!$this->app->environment('testing') || $this->app->configurationIsCached()
            || config('database.default') !== 'sqlite'
            || config('database.connections.sqlite.driver') !== 'sqlite'
            || config('database.connections.sqlite.database') !== ':memory:'
            || config('database.connections.sqlite.url')) {
            throw new RuntimeException('Behat requires uncached testing configuration and in-memory SQLite.');
        }
    }

    public function finishScenario(): void
    {
        $this->tearDown();
    }
}
