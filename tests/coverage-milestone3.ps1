# Run from PowerShell with ./tests/coverage-milestone3.ps1
$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
$previousMode = $env:XDEBUG_MODE
try {
    $env:XDEBUG_MODE = 'coverage'
    $options = @()
    if (-not (php -m | Select-String '^xdebug$')) {
        $dll = 'vendor/xdebug-local/xdebug.dll'
        if (-not (Test-Path $dll)) {
            throw 'Install Xdebug for your PHP CLI or put the matching Windows DLL in vendor/xdebug-local/xdebug.dll.'
        }
        $options = @('-d', "zend_extension=$((Resolve-Path $dll).Path)")
    }
    php @options vendor/bin/pest --configuration tests/milestone3.xml --colors=never --fail-on-empty-test-suite `
        tests/Unit/Services/ReportServiceTest.php tests/Unit/Services/AnswerServiceTest.php `
        tests/Unit/Services/AdminServiceTest.php `
        --coverage-html reports/milestone3/html --coverage-clover reports/milestone3/clover.xml
    if ($LASTEXITCODE -ne 0) { throw "Coverage run failed ($LASTEXITCODE)" }
} finally {
    $env:XDEBUG_MODE = $previousMode
    Pop-Location
}
