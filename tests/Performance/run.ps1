#requires -Version 7.4
param(
    [switch]$SmokeOnly,
    [switch]$MultiWorker,
    [switch]$Transactions,
    [switch]$Capacity,
    [switch]$Endurance,
    [switch]$LittleLaw,
    [switch]$Scaling,
    [ValidateSet('small','medium','large')][string]$Volume,
    [switch]$RefreshStats,
    [string]$Nginx = 'C:/laragon/bin/nginx/nginx-1.22.0/nginx.exe',
    [string]$MysqlBin = 'C:\laragon\bin\mysql\mysql-8.0.30-winx64\bin',
    [string]$K6 = "$PSScriptRoot/tools/k6-v2.4.0-windows-amd64/k6.exe"
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path "$PSScriptRoot/../..").Path
$id = [guid]::NewGuid().ToString('N')
$work = "$PSScriptRoot/.runtime/$id"
$reports = "$root/reports/performance/$id"
$secret = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
$admin = [guid]::NewGuid().ToString('N')
$php = (Get-Command php).Source
$envs = @{ PERF_RUN = $id; XDEBUG_MODE = 'off' }
$envs.PERF_VOLUME = ''
$envs.PERF_TRANSACTIONS = ''
$envs.PERF_CAPACITY = ''
if ($Endurance -or $LittleLaw -or $Scaling) {
    if ($Capacity -or ($Endurance -and $LittleLaw) -or ($Scaling -and ($Endurance -or $LittleLaw))) { throw 'Choose only one mixed workload profile' }
    $Capacity = $true
}
if ($Capacity) {
    if ($Transactions -or $Volume) { throw 'Capacity uses a dedicated medium dataset' }
    $Volume = 'medium'
    $RefreshStats = $true
    $envs.PERF_CAPACITY = '1'
}
if ($Transactions) {
    if ($Volume -or $RefreshStats) { throw 'Transactions use their own dataset' }
    $MultiWorker = $true
    $envs.PERF_TRANSACTIONS = '1'
}
$mysql = $server = $null
$workers = @()
$ports = @(8792,33816)
if ($Volume) {
    $MultiWorker = $true
    $envs.PERF_VOLUME = $Volume
}
if ($MultiWorker) {
    $cgi = Join-Path (Split-Path $php) 'php-cgi.exe'
    $envs.PHP_FCGI_MAX_REQUESTS = '0'
    $ports += 9181..9184
    foreach ($file in $Nginx,$cgi) {
        if (!(Test-Path -LiteralPath $file)) { throw "Missing $file" }
    }
}
foreach ($file in $K6, "$MysqlBin/mysqld.exe", "$MysqlBin/mysqladmin.exe", "$root/vendor/autoload.php") {
    if (!(Test-Path -LiteralPath $file)) { throw "Missing $file" }
}
foreach ($port in $ports) {
    $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,$port)
    try { $listener.Start() } finally { $listener.Stop() }
}
New-Item -ItemType Directory $work -Force | Out-Null
New-Item -ItemType Directory $reports -Force | Out-Null
Write-Host "Run $id"
$secret | Set-Content "$work/secret" -Encoding ascii
@"
ALTER USER 'root'@'localhost' IDENTIFIED BY '$admin';
CREATE DATABASE why_perf;
CREATE USER 'why_perf'@'127.0.0.1' IDENTIFIED BY '$secret';
GRANT ALL ON why_perf.* TO 'why_perf'@'127.0.0.1';
"@ | Set-Content "$work/init.sql" -Encoding ascii
"[client]$([Environment]::NewLine)password=$admin" | Set-Content "$work/admin.cnf" -Encoding ascii
$client = @("--defaults-file=$work/admin.cnf", '-h127.0.0.1', '-P33816', '-uroot')
Push-Location $root
try {
    & node node_modules/vite/bin/vite.js build --outDir public/build/performance --base /build/performance/ > "$work/vite.log"
    if ($LASTEXITCODE) { throw 'Vite failed' }
    $options = @('--no-defaults', "--datadir=$work/data", '--bind-address=127.0.0.1', '--port=33816', '--mysqlx=OFF', '--console')
    & "$MysqlBin/mysqld.exe" @options --initialize-insecure 2> "$work/initialize.log"
    if ($LASTEXITCODE) { throw "Check $work/initialize.log" }
    $argsDb = ($options + "--init-file=$work/init.sql" | ForEach-Object { '"' + $_ + '"' }) -join ' '
    $mysql = Start-Process "$MysqlBin/mysqld.exe" -ArgumentList $argsDb -WindowStyle Hidden -PassThru -RedirectStandardError "$work/mysql.log"
    for ($i=0; $i -lt 40; $i++) {
        if ($mysql.HasExited) { throw "Check $work/mysql.log" }
        & "$MysqlBin/mysqladmin.exe" @client --connect-timeout=1 status *> $null
        if (!$LASTEXITCODE) { break }
        Start-Sleep -Milliseconds 500
    }
    if ($i -eq 40) { throw 'MySQL startup failed' }
    $setup = Start-Process $php -ArgumentList 'tests/Performance/server.php' -Environment $envs -WindowStyle Hidden -PassThru -Wait -RedirectStandardOutput "$work/setup.log" -RedirectStandardError "$work/setup.err"
    $fixture = if ($Transactions) { 'plan.json' } else { 'post' }
    if ($setup.ExitCode -or !(Test-Path "$work/$fixture")) { throw "Check $work/setup.log and setup.err" }
    if ($Volume -and $RefreshStats) {
        # Only the isolated schema verified by server.php, after the seed transaction commits.
        & "$MysqlBin/mysql.exe" @client --batch why_perf -e 'ANALYZE TABLE users,topics,posts,post_comments,user_votes,user_topic_following,user_genres' > "$reports/statistics.tsv"
        if ($LASTEXITCODE -or (Select-String 'error' "$reports/statistics.tsv")) { throw 'Statistics refresh failed' }
    }
    if ($MultiWorker) {
        New-Item -ItemType Directory -Path "$work/logs","$work/temp" | Out-Null
        (Get-Content "$PSScriptRoot/nginx.conf" -Raw).Replace('@ROOT@',$root.Replace('\','/')) | Set-Content "$work/nginx.conf" -Encoding utf8NoBOM
        foreach ($port in 9181..9184) {
            $workers += Start-Process $cgi -ArgumentList "-b 127.0.0.1:$port" -Environment $envs -WindowStyle Hidden -PassThru -RedirectStandardError "$work/php-$port.log"
        }
        $server = Start-Process $Nginx -WorkingDirectory $work -ArgumentList '-p ./ -c nginx.conf' -WindowStyle Hidden -PassThru -RedirectStandardError "$work/nginx.log"
        Start-Sleep -Seconds 2
        $pids = foreach ($n in 1..4) {
            $response = Invoke-WebRequest 'http://127.0.0.1:8792/login' -NoProxy -TimeoutSec 15
            if ($response.Headers['X-Performance-Run'][0] -ne $id) { throw 'Wrong test server' }
            [int]$response.Headers['X-Performance-Worker'][0]
        }
        if (Compare-Object $workers.Id $pids) { throw 'Worker verification failed' }
        Write-Host "Verified PHP workers: $pids"
        $pids | ConvertTo-Json | Set-Content "$reports/workers.json"
    } else {
        $server = Start-Process $php -ArgumentList '-S 127.0.0.1:8792 -t public tests/Performance/server.php' -Environment $envs -WindowStyle Hidden -PassThru -RedirectStandardError "$work/php.log"
    }
    Start-Sleep -Seconds 1
    if ($server.HasExited) { throw "Check $work/php.log" }
    if ($Transactions) {
        & "$PSScriptRoot/transactions.ps1" -K6 $K6 -RunId $id -SmokeOnly:$SmokeOnly
        return
    }
    $post = Get-Content "$work/post"
    if ($Scaling) {
        & "$PSScriptRoot/scaling.ps1" -K6 $K6 -RunId $id -Processes (@($mysql,$server) + $workers) -SmokeOnly:$SmokeOnly
        return
    }
    if ($Capacity) {
        & "$PSScriptRoot/capacity.ps1" -K6 $K6 -RunId $id -Processes (@($mysql,$server) + $workers) -SmokeOnly:$SmokeOnly -Endurance:$Endurance -LittleLaw:$LittleLaw
        return
    }
    if ($Volume) {
        & "$PSScriptRoot/load.ps1" -K6 $K6 -RunId $id -Volume $Volume -SmokeOnly:$SmokeOnly
        return
    }
    $rounds = if ($SmokeOnly) { 0 } else { 3 }
    $failed = @()
    for ($round=0; $round -le $rounds; $round++) {
        $mode = if ($round) { "baseline-$round" } else { 'smoke' }
        foreach ($case in 'PERF-01','PERF-02','PERF-03') {
            Write-Host "$mode $case"
            $out = "reports/performance/$id/$mode-$case.json"
            & $K6 run --quiet --no-usage-report -e "RUN_ID=$id" -e "CASE_ID=$case" -e "POST_ID=$post" -e "MODE=$mode" -e "OUTPUT=$out" tests/Performance/scenario.js
            if ($LASTEXITCODE) {
                if ($round -and $LASTEXITCODE -eq 99) { $failed += "$mode $case" }
                else { throw "Failed $mode $case, check $work/php.log and $out" }
            }
        }
    }
    & node tests/Performance/report.cjs $reports
    if ($LASTEXITCODE) { throw 'Report failed' }
    if ($failed.Count) { throw "Thresholds failed: $failed" }
} finally {
    if ($server -and !$server.HasExited) { $server.Kill(); $server.WaitForExit() }
    foreach ($worker in $workers) {
        if (!$worker.HasExited) { $worker.Kill(); $worker.WaitForExit() }
    }
    if ($mysql -and !$mysql.HasExited) {
        & "$MysqlBin/mysqladmin.exe" @client shutdown
        if (!$mysql.WaitForExit(10000)) { $mysql.Kill() }
    }
    Pop-Location
}
