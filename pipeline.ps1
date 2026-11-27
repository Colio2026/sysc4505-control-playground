# Local checks, same idea as the Capstone pipeline: this file only orchestrates, each step calls one step file.
#
#   Step 0   code checks + tests            tools\run_checks.py
#            hygiene, Python syntax, the answer key against an independent numpy/sympy recomputation,
#            every level played through the engine in headless Edge (answer key, 200 remixes each, plots),
#            and the real app driven by clicks and typing.
#
# Usage (from a PowerShell prompt):
#   ./pipeline.ps1          # everything, about a minute
#   ./pipeline.ps1 -Fast    # skip the headless-browser tests

param([switch]$Fast)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot

function Step($msg) { Write-Host "`n=== $msg ===" -ForegroundColor Cyan }

$py = "python"
$venvPy = Join-Path $PSScriptRoot ".venv/Scripts/python.exe"
if (Test-Path -LiteralPath $venvPy) { $py = $venvPy }

Step "0. Code checks + tests"
$checkArgs = @()
if ($Fast) { $checkArgs += "--fast" }
& $py tools/run_checks.py @checkArgs
if ($LASTEXITCODE -ne 0) { Write-Host "`nChecks failed." -ForegroundColor Red; exit 1 }
Write-Host "`nAll checks passed." -ForegroundColor Green
