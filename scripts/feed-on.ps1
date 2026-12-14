# feed-on.ps1 - resume the live camera feed for a study session.
# Clears the pause flag (so the watchdog protects the feed again) and
# starts MediaMTX. The player reconnects on its own within ~15s.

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

# 1) Start a fresh study session: clear the pause flag so the watchdog protects
#    the feed again, and stamp the session start so the "studying for" timer is
#    anchored to now and survives camera reconnects / MediaMTX restarts.
New-Item -ItemType Directory -Path $logsDir -Force | Out-Null
Remove-Item -Path $pauseFlag -Force -ErrorAction SilentlyContinue
Get-Date -Format 'o' | Set-Content -Path $sessionFile

# 2) Start MediaMTX. A previous run can leave the NSSM wrapper wedged in
#    StopPending; Start-Service refuses to start from that state, so clear it
#    by force-killing the wrapper (and freeing port 8888) before starting.
$svcObj = Get-Service $service -ErrorAction SilentlyContinue
if ($svcObj -and $svcObj.Status -ne 'Running') {
    if ($svcObj.Status -ne 'Stopped') {
        $wrapperPid = (Get-CimInstance Win32_Service -Filter "Name='$service'").ProcessId
        if ($wrapperPid -and $wrapperPid -ne 0) { Stop-Process -Id $wrapperPid -Force }
        $portPid = (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
        if ($portPid) { Stop-Process -Id $portPid -Force }
        Start-Sleep -Seconds 3
    }
    Start-Service $service
}
Start-Sleep -Seconds 3

# 3) Verify it's listening (give it one more moment if it's still spinning up)
$listening = [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
if (-not $listening) {
    Start-Sleep -Seconds 4
    $listening = [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
}

if ($listening) {
    Write-Host "Camera feed ON. MediaMTX listening on $port - the feed reconnects within ~15s." -ForegroundColor Green
} else {
    Write-Host "Started $service but port $port isn't listening yet. Wait a few seconds and check the site." -ForegroundColor Yellow
}
