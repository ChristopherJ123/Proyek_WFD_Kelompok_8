$ErrorActionPreference = 'Stop'
$tools = Join-Path $PSScriptRoot tools
New-Item -ItemType Directory -Force $tools | Out-Null
$archive = Join-Path $tools k6.zip
$version = '2.4.0'
Invoke-WebRequest "https://github.com/grafana/k6/releases/download/v$version/k6-v$version-windows-amd64.zip" -OutFile $archive
if ((Get-FileHash $archive -Algorithm SHA256).Hash -ne 'aaa90b3afc336faf90172c7addf45c4f41305f6f188e3d564f79466e80ac68e3') {
    throw 'Checksum k6 tidak cocok.'
}
Expand-Archive -LiteralPath $archive -DestinationPath $tools -Force
& "$tools/k6-v$version-windows-amd64/k6.exe" version
