$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Output = Join-Path $Root "SkillBridgeAI_Phase1_Deployable.zip"
if (Test-Path $Output) { Remove-Item $Output -Force }
$Files = Get-ChildItem -Path $Root -Recurse -File | Where-Object {
    $_.FullName -ne $Output -and
    $_.FullName -notmatch '[\\/](node_modules|\.venv|venv|__pycache__|\.git|dist|\.pytest_cache)[\\/]'
}
Compress-Archive -Path $Files.FullName -DestinationPath $Output -CompressionLevel Optimal
Write-Host "Created $Output"
