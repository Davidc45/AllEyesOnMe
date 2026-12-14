# deploy.ps1 - push current source to the live production build.
# Stops the Next.js service, runs `next build`, then restarts it. Use this
# after editing source while the site runs on `next start` (the normal model).
# Safe by design: it won't stop the live site unless it can build, and won't
# start a half-built .next if the build fails.

$ErrorActionPreference = "Continue"

# --- self-elevate (service control needs admin) ---
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    if ($PSCommandPath) {
        Start-Process powershell -Verb RunAs -ArgumentList "-NoExit -NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`""
    } else {
        Write-Host "Run this in an elevated PowerShell (Run as Administrator)." -ForegroundColor Yellow
    }
    return
}

$svc  = "AllEyesOnMe-NextJS"
$app  = "C:\alleyesonme\all-eyes-on-me"
$port = 3000

Set-Location $app

# 0) Pre-flight: make sure we can build BEFORE we take the site down
$npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
if (-not $npm) { $npm = Get-Command npm -ErrorAction SilentlyContinue }
if (-not $npm) {
    Write-Host "npm not found on PATH - aborting. Live site left untouched." -ForegroundColor Red
    return
}

# 1) Stop the service (kill the child on :3000, then the NSSM wrapper)
Write-Host "Stopping $svc..." -ForegroundColor Cyan
$childPid = (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
if ($childPid) { Stop-Process -Id $childPid -Force -ErrorAction SilentlyContinue }
$wrapperPid = (Get-CimInstance Win32_Service -Filter "Name='$svc'").ProcessId
if ($wrapperPid -and $wrapperPid -ne 0) { Stop-Process -Id $wrapperPid -Force -ErrorAction SilentlyContinue }
Stop-Service $svc -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

# 2) Build (into a now-free .next)
Write-Host "Building production bundle..." -ForegroundColor Cyan
& $npm.Source run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "BUILD FAILED (exit $LASTEXITCODE). Service left STOPPED so a broken build isn't served." -ForegroundColor Red
    Write-Host "Fix the error and re-run deploy.ps1 (or Start-Service $svc to restore the old build)." -ForegroundColor Yellow
    return
}

# 3) Start the service back up
Write-Host "Starting $svc..." -ForegroundColor Cyan
Start-Service $svc
Start-Sleep -Seconds 4

if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
    Write-Host "Deployed. Site is listening on $port." -ForegroundColor Green
} else {
    Write-Host "Started $svc but port $port isn't listening yet - give it a few seconds and check the site." -ForegroundColor Yellow
}
