<?php

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Foundation\Bootstrap\LoadConfiguration;
use Illuminate\Foundation\Vite;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

$root = dirname(__DIR__, 2);
$id = getenv('PERF_RUN');
if (!in_array(PHP_SAPI, ['cli', 'cli-server', 'cgi-fcgi'], true) || !preg_match('/^[a-f0-9]{32}$/D', $id)) {
    throw new RuntimeException('Use run.ps1');
}
$runtime = __DIR__.'/.runtime/'.$id;
$secret = trim(file_get_contents($runtime.'/secret'));
if (!preg_match('/^[a-f0-9]{64}$/D', $secret)) {
    throw new RuntimeException('Missing run credentials');
}
foreach ([
    'APP_ENV' => 'performance', 'APP_DEBUG' => 'false', 'APP_URL' => 'http://127.0.0.1:8792',
    'APP_KEY' => 'base64:'.base64_encode(hash('sha256', 'app'.$secret, true)),
    'APP_CONFIG_CACHE' => $runtime.'/config.php', 'APP_ROUTES_CACHE' => $runtime.'/routes.php',
    'DB_CONNECTION' => 'mysql', 'DB_URL' => '', 'DB_SOCKET' => '', 'DB_HOST' => '127.0.0.1',
    'DB_PORT' => '33816', 'DB_DATABASE' => 'why_perf', 'DB_USERNAME' => 'why_perf',
    'DB_PASSWORD' => $secret, 'SESSION_DRIVER' => 'database', 'SESSION_CONNECTION' => 'mysql',
    'SESSION_COOKIE' => 'why_perf', 'CACHE_STORE' => 'database', 'QUEUE_CONNECTION' => 'sync',
    'MAIL_MAILER' => 'array', 'BCRYPT_ROUNDS' => '12', 'LOG_CHANNEL' => 'stderr',
] as $key => $value) {
    $_ENV[$key] = $_SERVER[$key] = $value;
}
require $root.'/vendor/autoload.php';
$app = require $root.'/bootstrap/app.php';
$app->useEnvironmentPath($runtime);
$app->afterBootstrapping(LoadConfiguration::class, function ($app) use ($runtime, $secret) {
    $db = config('database.connections.mysql');
    if ($app->configurationIsCached() || config('database.default') !== 'mysql'
        || $db['host'] !== '127.0.0.1' || (int) $db['port'] !== 33816 || $db['url'] || $db['unix_socket']
        || $db['database'] !== 'why_perf' || $db['username'] !== 'why_perf' || $db['password'] !== $secret
        || config('app.debug')) {
        throw new RuntimeException('Invalid performance environment');
    }
    config(['view.compiled' => $runtime, 'filesystems.disks.public.root' => $runtime.'/uploads']);
});
$app->booted(fn () => $app->make(Vite::class)->useHotFile($runtime.'/hot')->useBuildDirectory('build/performance'));

if (PHP_SAPI === 'cli') {
    $kernel = $app->make(Kernel::class);
    $kernel->bootstrap();
    $actual = DB::selectOne('SELECT @@datadir AS path, DATABASE() AS db');
    if ($actual->db !== 'why_perf' || realpath($actual->path) !== realpath($runtime.'/data')) {
        throw new RuntimeException('Refusing to migrate an external database');
    }
    if (($argv[1] ?? '') === 'verify') {
        require __DIR__.'/verify.php';
        exit;
    }
    if ($kernel->call('migrate', ['--force' => true]) !== 0) {
        throw new RuntimeException($kernel->output());
    }
    if (getenv('PERF_TRANSACTIONS')) {
        require __DIR__.'/transactions-seed.php';
    } elseif (getenv('PERF_VOLUME')) {
        require __DIR__.'/volume.php';
    } else {
        require __DIR__.'/seed.php';
    }
    exit;
}
header('X-Performance-Run: '.$id);
header('X-Performance-Worker: '.getmypid());
$app->handleRequest(Request::capture());
