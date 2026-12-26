#requires -Version 7.4
param(
    [switch]$SmokeOnly,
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
$mysql = $server = $null
foreach ($file in $K6, "$MysqlBin/mysqld.exe", "$MysqlBin/mysqladmin.exe", "$root/vendor/autoload.php") {
    if (!(Test-Path -LiteralPath $file)) { throw "Missing $file" }
}
foreach ($port in 8792,33816) {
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
    if ($setup.ExitCode -or !(Test-Path "$work/post")) { throw "Check $work/setup.log and setup.err" }
    $server = Start-Process $php -ArgumentList '-S 127.0.0.1:8792 -t public tests/Performance/server.php' -Environment $envs -WindowStyle Hidden -PassThru -RedirectStandardError "$work/php.log"
    Start-Sleep -Seconds 1
    if ($server.HasExited) { throw "Check $work/php.log" }
    $post = Get-Content "$work/post"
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
    if ($mysql -and !$mysql.HasExited) {
        & "$MysqlBin/mysqladmin.exe" @client shutdown
        if (!$mysql.WaitForExit(10000)) { $mysql.Kill() }
    }
    Pop-Location
}
