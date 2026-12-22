# Measure all service unit tests in one Pest process.
$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
$previousMode = $env:XDEBUG_MODE
try {
    $env:XDEBUG_MODE = 'coverage'
    $options = @()
    if (-not (php -m | Select-String '^xdebug$')) {
        $dll = 'vendor/xdebug-local/xdebug.dll'
        if (-not (Test-Path $dll)) {
            throw 'Enable Xdebug for CLI PHP or install the matching DLL at vendor/xdebug-local/xdebug.dll.'
        }
        $options = @('-d', "zend_extension=$((Resolve-Path $dll).Path)")
    }
    $out = 'reports/combined'
    New-Item -ItemType Directory -Force -Path $out | Out-Null
    php @options vendor/bin/pest --configuration tests/coverage-services.xml tests/Unit/Services `
        --colors=never --fail-on-empty-test-suite --fail-on-warning `
        --coverage-html "$out/html" --coverage-clover "$out/clover.xml" --log-junit "$out/junit.xml"
    if ($LASTEXITCODE -ne 0) { throw "Service coverage run failed ($LASTEXITCODE)" }

    $metrics = ([xml](Get-Content "$out/clover.xml" -Raw)).coverage.project.metrics
    if (!$metrics.statements) { throw 'No service coverage metrics generated.' }
    Write-Host "$($metrics.files) files, $($metrics.coveredstatements)/$($metrics.statements) executable lines covered."
    Write-Host (Resolve-Path "$out/html/index.html").Path
} finally {
    $env:XDEBUG_MODE = $previousMode
    Pop-Location
}
