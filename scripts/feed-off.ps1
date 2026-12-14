# feed-off.ps1 - pause the live camera feed while away from the desk.
# Stops MediaMTX and drops a flag so the watchdog won't auto-restart it.
# The site will show "FEED OFFLINE / not at the desk right now".

$ErrorActionPreference = "SilentlyContinue"

# --- Service control needs admin: relaunch elevated if we aren't ---
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    if ($PSCommandPath) {
        Start-Process powershell -Verb RunAs -ArgumentList "-NoExit -NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`""
    } else {
        Write-Host "Run this in an elevated PowerShell (Run as Administrator)." -ForegroundColor Yellow
    }
    return
}

$service     = "AllEyesOnMe-MediaMTX"
$port        = 8888
$logsDir     = "C:\alleyesonme\all-eyes-on-me\logs"
$pauseFlag   = Join-Path $logsDir "feed-paused.flag"
$sessionFile = Join-Path $logsDir "session-start.txt"

# 1) End the study session (clear its start stamp) and tell the watchdog this
#    pause is intentional so it leaves the feed off.
New-Item -ItemType Directory -Path $logsDir -Force | Out-Null
Get-Date -Format 'o' | Set-Content -Path $pauseFlag
Remove-Item -Path $sessionFile -Force -ErrorAction SilentlyContinue

# 2) Stop MediaMTX - graceful first, then force-kill if it won't let go
Stop-Service $service -Force
Start-Sleep -Seconds 2

$portPid = (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
if ($portPid) {
    $wrapperPid = (Get-CimInstance Win32_Service -Filter "Name='$service'").ProcessId
    if ($wrapperPid -and $wrapperPid -ne 0) { Stop-Process -Id $wrapperPid -Force }
    Stop-Process -Id $portPid -Force
    Start-Sleep -Seconds 1
    Stop-Service $service -Force
}

# 3) Report
if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
    Write-Host "MediaMTX is still listening on $port - feed not fully off. Re-run this script." -ForegroundColor Red
} else {
    Write-Host "Camera feed OFF. Site shows 'FEED OFFLINE'; watchdog will leave it paused." -ForegroundColor Green
}
