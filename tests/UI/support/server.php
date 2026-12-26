<?php

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Foundation\Bootstrap\LoadConfiguration;
use Illuminate\Foundation\Vite;
use Illuminate\Http\Request;
use Tests\Factories\UserFactory;

$root = dirname(__DIR__, 3);
$run = getenv('UI_RUN');
if (!preg_match('/^[a-f0-9]{24}$/', (string) $run) || !in_array(PHP_SAPI, ['cli', 'cli-server'], true)) {
    throw new RuntimeException('Start the UI server through Playwright.');
}

$setup = PHP_SAPI === 'cli';
$runtime = dirname(__DIR__).'/.runtime/'.$run;
$db = $runtime.'/ui.sqlite';
if ($setup) {
    if (!is_file($root.'/public/build/ui-tests/manifest.json')) {
        throw new RuntimeException('Missing test Vite build.');
    }
    if (!mkdir($runtime, 0700, true) || !touch($db)) {
        throw new RuntimeException('Could not initialize a fresh UI database.');
    }
} elseif (!is_file($db)) {
    throw new RuntimeException('Missing UI database.');
} else {
    // Let PHP serve only static files beneath the public document root.
    $path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
    if (preg_match('~^/(build|storage|fonts)/~', $path) && is_file($root.'/public'.$path)) {
        return false;
    }
}

foreach ([
    'APP_ENV' => 'ui',
    'APP_DEBUG' => 'false',
    'APP_CONFIG_CACHE' => $runtime.'/config.php',
    'APP_ROUTES_CACHE' => $runtime.'/routes.php',
    'DB_CONNECTION' => 'sqlite',
    'DB_DATABASE' => $db,
    'DB_URL' => '',
    'SESSION_DRIVER' => 'database',
    'SESSION_CONNECTION' => 'sqlite',
    'SESSION_COOKIE' => 'why_ui',
    'CACHE_STORE' => 'array',
    'QUEUE_CONNECTION' => 'sync',
    'MAIL_MAILER' => 'array',
    'BCRYPT_ROUNDS' => '4',
    'LOG_CHANNEL' => 'stderr',
] as $key => $value) {
    $_ENV[$key] = $_SERVER[$key] = $value;
}

require $root.'/vendor/autoload.php';
$app = require $root.'/bootstrap/app.php';
$app->afterBootstrapping(LoadConfiguration::class, function ($app) use ($db, $runtime) {
    if ($app->configurationIsCached() || config('database.default') !== 'sqlite'
        || config('database.connections.sqlite.driver') !== 'sqlite'
        || config('database.connections.sqlite.database') !== $db
        || config('database.connections.sqlite.url')) {
        throw new RuntimeException('Refusing to use an external database for UI tests.');
    }
    config(['view.compiled' => $runtime, 'filesystems.disks.public.root' => $runtime.'/uploads']);
});
$app->booted(fn () => $app->make(Vite::class)->useHotFile($runtime.'/hot')->useBuildDirectory('build/ui-tests'));

if ($setup) {
    $kernel = $app->make(Kernel::class);
    $kernel->bootstrap();
    if ($kernel->call('migrate', ['--force' => true]) !== 0) {
        throw new RuntimeException($kernel->output());
    }
    (require dirname(__DIR__, 2).'/Factories/roles.php')();
    $education = Tests\Factories\GenreFactory::new()->create(['name' => 'Education']);
    UserFactory::new()->member()->create(['username' => 'alice', 'email' => 'alice@example.test']);
    require __DIR__.'/discovery.php';
    require __DIR__.'/moderation.php';
    require __DIR__.'/messaging.php';
    exit(0);
}

$app->handleRequest(Request::capture());
