param($K6, $RunId, $Volume, [switch]$SmokeOnly)
$ErrorActionPreference = 'Stop'
$dir = "reports/performance/$RunId"
$stages = if ($SmokeOnly) { 'smoke' } else { 'smoke','vu1','vu5','vu10' }
$failed = @()
foreach ($stage in $stages) {
    $vus = if ($stage -eq 'smoke') { 1 } else { [int]$stage.Substring(2) }
    & $K6 run --quiet --no-usage-report -e "RUN_ID=$RunId" -e "VOLUME=$Volume" -e "USERS=$vus" -e "MODE=$stage" -e "OUTPUT=$dir/$stage.json" tests/Performance/load.js
    if ($LASTEXITCODE -and $LASTEXITCODE -ne 99) { throw "k6 error $LASTEXITCODE" }
    $rows = (Get-Content "$dir/$stage.json" -Raw | ConvertFrom-Json).rows
    if ($rows.Count -ne 8 -or ($rows | Where-Object { !$_.count -or $_.valid -ne 1 })) {
        throw "Invalid responses: $dir/$stage.json"
    }
    if ($LASTEXITCODE -or ($rows | Where-Object { !$_.pass })) { $failed += $stage }
}
if (!$SmokeOnly) {
    & node tests/Performance/load-report.cjs $dir
    if ($LASTEXITCODE) { throw 'Load report failed' }
}
if ($failed.Count) { throw "Latency thresholds failed: $failed" }
