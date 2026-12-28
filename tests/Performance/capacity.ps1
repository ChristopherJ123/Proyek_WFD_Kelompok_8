param($K6, $RunId, $Processes, [switch]$SmokeOnly, [switch]$Endurance, [switch]$LittleLaw)
$ErrorActionPreference = 'Stop'
$dir = "reports/performance/$RunId"
$script = 'tests/Performance/capacity.js'
& $K6 run --quiet --no-usage-report -e "RUN_ID=$RunId" -e MODE=smoke --summary-export "$dir/preflight.json" $script
if ($LASTEXITCODE) { throw 'Mixed workload preflight failed' }
if ($SmokeOnly) { return }
$mode = if ($LittleLaw) { 'little' } elseif ($Endurance) { 'endurance' } else { 'full' }
$arguments = "run --quiet --no-usage-report -e RUN_ID=$RunId -e MODE=$mode --out json=$dir/events.jsonl --summary-export $dir/k6.json $script"
$test = Start-Process $K6 -ArgumentList $arguments -WindowStyle Hidden -PassThru -RedirectStandardOutput "$dir/k6.log" -RedirectStandardError "$dir/k6.err"
try {
    $samples = @()
    $hot = 0
    $watch = [Diagnostics.Stopwatch]::StartNew()
    $last = 0
    $previous = 0
    while (!$test.WaitForExit(1000)) {
        $cpu = $ram = 0
        foreach ($proc in $Processes) {
            $proc.Refresh()
            if ($proc.HasExited) { throw 'Test server process stopped unexpectedly' }
            $cpu += $proc.TotalProcessorTime.TotalSeconds
            $ram += $proc.WorkingSet64
        }
        $now = $watch.Elapsed.TotalSeconds
        if ($last -gt 0) {
            $percent = 100 * ($cpu - $previous) / ($now - $last) / [Environment]::ProcessorCount
            $samples += [pscustomobject]@{ time=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds(); cpu=$percent; mib=$ram/1MB }
            if ($percent -gt 90 -or $ram -gt 4GB) { $hot++ } else { $hot=0 }
            if ($hot -ge 10) { throw 'Server resource safety limit reached' }
        }
        $previous = $cpu
        $last = $now
    }
} finally {
    if (!$test.HasExited) { $test.Kill(); $test.WaitForExit() }
    $samples | ConvertTo-Json | Set-Content "$dir/resources.json"
}
if ($test.ExitCode -notin 0,99) { throw "Check $dir/k6.err" }
if ($LittleLaw) {
    & node tests/Performance/little-report.cjs $dir
} elseif ($Endurance) {
    & node tests/Performance/endurance-report.cjs $dir
} else {
    & node tests/Performance/capacity-report.cjs $dir
}
if ($LASTEXITCODE -or $test.ExitCode) { throw "Performance limits exceeded. Review $dir/index.html" }
