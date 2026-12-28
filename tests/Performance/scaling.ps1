param($K6, $RunId, $Processes, [switch]$SmokeOnly)
$ErrorActionPreference = 'Stop'
$root = "reports/performance/$RunId"
$script = 'tests/Performance/capacity.js'
& $K6 run --quiet --no-usage-report -e "RUN_ID=$RunId" -e MODE=smoke --summary-export "$root/preflight.json" $script
if ($LASTEXITCODE) { throw 'Scaling preflight failed' }
if ($SmokeOnly) { return }

function Read-ProcessTotals($Group) {
    $cpu = $ram = 0
    foreach ($proc in $Group) {
        $proc.Refresh()
        if ($proc.HasExited) { throw 'Process exited before end of measurement' }
        $cpu += $proc.TotalProcessorTime.TotalSeconds
        $ram += $proc.WorkingSet64
    }
    return @{ cpu=$cpu; mib=$ram/1MB }
}

$seconds = 40
foreach ($case in (Get-Content "$PSScriptRoot/scaling.json" -Raw | ConvertFrom-Json)) {
    $name, $total, $parts = $case
    $dir = "$root/$name"
    New-Item -ItemType Directory $dir | Out-Null
    $count = $total / $parts
    $jobs = @()
    $samples = @()
    $previous = @{}
    $hot = 0
    $start = [DateTimeOffset]::UtcNow.AddSeconds(12 + $total).ToUnixTimeMilliseconds()
    Write-Host "$name / $parts x $count VU"
    try {
        for ($i=0; $i -lt $parts; $i++) {
            $out = "$dir/worker-$i"
            $arguments = "run --quiet --no-usage-report --address=127.0.0.1:$($i+16565) -e RUN_ID=$RunId -e MODE=scaling -e OFFSET=$($i*$count) -e COUNT=$count -e START_MS=$start -e SECONDS_RUN=$seconds --out json=$out.jsonl --summary-export $out.json $script"
            $jobs += Start-Process $K6 -ArgumentList $arguments -WindowStyle Hidden -PassThru -RedirectStandardOutput "$out.log" -RedirectStandardError "$out.err"
        }
        $groups = @{ server=$Processes }
        for ($i=0; $i -lt $parts; $i++) { $groups["worker-$i"] = @($jobs[$i]) }
        $last = 0
        while (($now = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()) -lt ($start + 1000*$seconds)) {
            $cpu = $ram = 0
            foreach ($key in $groups.Keys) {
                $value = Read-ProcessTotals $groups[$key]
                if ($last -ge $start) {
                    $percent = 100000 * ($value.cpu - $previous[$key]) / (($now-$last)*[Environment]::ProcessorCount)
                    $samples += @{ time=$now; group=$key; cpu=$percent; mib=$value.mib }
                    $cpu += $percent
                    $ram += $value.mib
                }
                $previous[$key] = $value.cpu
            }
            if ($cpu -gt 90 -or $ram -gt 4096) { $hot++ } else { $hot=0 }
            if ($hot -ge 10) { throw 'Resource safety limit reached' }
            $last = $now
            Start-Sleep -Milliseconds 1000
        }
        foreach ($job in $jobs) {
            if (!$job.WaitForExit(25000) -or $job.ExitCode -notin 0,99) { throw "Check $dir worker logs" }
        }
    } finally {
        foreach ($job in $jobs) { if (!$job.HasExited) { $job.Kill(); $job.WaitForExit() } }
        @{ start=$start; seconds=$seconds; cores=[Environment]::ProcessorCount; samples=$samples } |
            ConvertTo-Json -Depth 5 | Set-Content "$dir/resources.json"
    }
}
& node tests/Performance/scaling-report.cjs $root
if ($LASTEXITCODE) { throw "Check $root/index.html and worker logs" }
