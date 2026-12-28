param($K6, $RunId, [switch]$SmokeOnly)
$ErrorActionPreference = 'Stop'
$dir = "reports/performance/$RunId"
$work = "$PSScriptRoot/.runtime/$RunId"
function Confirm-TransactionState([int]$Completed) {
    $verify = Start-Process (Get-Command php).Source -ArgumentList "tests/Performance/server.php verify $Completed" -WindowStyle Hidden -PassThru -Wait -Environment @{PERF_RUN=$RunId; XDEBUG_MODE='off'} -RedirectStandardError "$work/verify-$Completed.err" -RedirectStandardOutput "$work/verify-$Completed.log"
    if ($verify.ExitCode -or !(Test-Path "$dir/db-$Completed.json")) {
        throw "Database mismatch or verifier failure: $dir/db-$Completed.json and $work/verify-$Completed.err"
    }
    Write-Host "MySQL verified after $Completed VU"
}
Confirm-TransactionState 0
$failed = @()
$stages = if ($SmokeOnly) { 1 } else { 1,5,10 }
foreach ($vus in $stages) {
    & $K6 run --quiet --no-usage-report -e "RUN_ID=$RunId" -e "USERS=$vus" -e "OUTPUT=$dir/tx-$vus.json" tests/Performance/transactions.js
    $code = $LASTEXITCODE
    Confirm-TransactionState $vus
    if ($code -and $code -ne 99) { throw "k6 failed: $code" }
    if ($code) { $failed += $vus }
}
& node tests/Performance/transaction-report.cjs $dir
if ($LASTEXITCODE) { throw 'Transaction report failed' }
if ($failed.Count) { throw "Threshold failure at VU: $failed" }
