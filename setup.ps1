# One-time developer setup: a .venv with the test tools. Not needed to play (run.bat needs only Python).
#   ./setup.ps1
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot

if (-not (Get-Command python -ErrorAction SilentlyContinue)) { Write-Error "Python 3.11 or newer is required: https://www.python.org/downloads/"; exit 1 }
if (-not (Test-Path -LiteralPath ".venv")) {
    Write-Host "Creating .venv" -ForegroundColor Cyan
    python -m venv .venv
}
& ".venv/Scripts/python.exe" -m pip install --disable-pip-version-check -q -r requirements-dev.txt
if ($LASTEXITCODE -ne 0) { Write-Error "pip install failed"; exit 1 }
Write-Host "Ready. Play: ./run.bat    Check: ./pipeline.ps1" -ForegroundColor Green
