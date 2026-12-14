$logPath = "C:\alleyesonme\all-eyes-on-me\logs\watchdog.log"
$cooldownMinutes = 5

# When this flag exists the camera feed is intentionally off (feed-off.ps1),
# so the watchdog must NOT resurrect MediaMTX - otherwise it would fight the
# manual pause every 5 minutes. Next.js and Cloudflared are still monitored.
$feedPausedFlag = "C:\alleyesonme\all-eyes-on-me\logs\feed-paused.flag"

$servicePorts = @{
    "AllEyesOnMe-MediaMTX" = 8888
    "AllEyesOnMe-NextJS"   = 3000
}

function Log($msg) {
    $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $msg"
    Add-Content -Path $logPath -Value $line
}

function CooldownPath($serviceName) {
    "C:\alleyesonme\all-eyes-on-me\logs\watchdog-last-restart-$serviceName.txt"
}

function InCooldown($serviceName) {
    $path = CooldownPath $serviceName
    if (-not (Test-Path $path)) { return $false }
    $last = Get-Content $path | Select-Object -First 1
    $lastTime = [datetime]::Parse($last)
    return ((Get-Date) - $lastTime).TotalMinutes -lt $cooldownMinutes
}

function MarkRestart($serviceName) {
    Get-Date -Format 'o' | Set-Content -Path (CooldownPath $serviceName)
}

# A plain Restart-Service isn't reliable here - we've seen NSSM leave a
# "Running" service with no actual underlying process (true for MediaMTX,
# Next.js, and Cloudflared alike - Cloudflared hit this exact failure mode
# on a real reboot when DNS wasn't ready yet at boot and its own crash
# restart never kicked in). Kill anything real first, then do a genuine
# stop/start cycle, matching what worked manually every time.
function ForceRestart($serviceName) {
    $port = $servicePorts[$serviceName]

    $wrapperPid = (Get-CimInstance Win32_Service -Filter "Name='$serviceName'" -ErrorAction SilentlyContinue).ProcessId
    if ($wrapperPid -and $wrapperPid -ne 0) {
        Stop-Process -Id $wrapperPid -Force -ErrorAction SilentlyContinue
    }
    if ($port) {
        $portPid = (Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue).OwningProcess
        if ($portPid) {
            Stop-Process -Id $portPid -Force -ErrorAction SilentlyContinue
        }
    }
    Start-Sleep -Seconds 2

    Stop-Service $serviceName -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1
    Start-Service $serviceName -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 3

    if ($port) {
        $stillDown = -not (Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue)
        if ($stillDown) {
            Log "WARNING: $serviceName restarted but port $port still not listening"
        } else {
            Log "$serviceName confirmed listening on port $port after restart"
        }
    }
}

function RestartTarget($serviceName, $reason) {
    Log "$reason"
    if ($serviceName -eq "AllEyesOnMe-MediaMTX" -and (Test-Path $feedPausedFlag)) {
        Log "Feed intentionally paused (flag present) - skipping MediaMTX restart"
        return
    }
    if (InCooldown $serviceName) {
        Log "In cooldown, skipping restart of $serviceName"
        return
    }
    Log "Force-restarting $serviceName"
    ForceRestart $serviceName
    MarkRestart $serviceName
}

$localHealthy = $false

try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000/api/health" -TimeoutSec 10 -UseBasicParsing -ErrorAction Stop
    $body = $response.Content | ConvertFrom-Json
    if ($body.ok -eq $true) {
        Log "OK - lastSegmentAgeMs=$($body.lastSegmentAgeMs)"
        $localHealthy = $true
    } else {
        RestartTarget "AllEyesOnMe-MediaMTX" "UNHEALTHY - $($body | ConvertTo-Json -Compress)"
    }
} catch {
    $webResponse = $_.Exception.Response
    if ($webResponse) {
        # Got a real HTTP response (e.g. 503) - Next.js is up, the stream itself is unhealthy
        $body = $null
        try {
            $stream = $webResponse.GetResponseStream()
            $reader = New-Object System.IO.StreamReader($stream)
            $body = $reader.ReadToEnd() | ConvertFrom-Json
        } catch {}
        $detail = if ($body) { $body | ConvertTo-Json -Compress } else { "(no body)" }
        RestartTarget "AllEyesOnMe-MediaMTX" "UNHEALTHY (HTTP $($webResponse.StatusCode.value__)) - $detail"
    } else {
        # No response at all - Next.js itself is unreachable
        RestartTarget "AllEyesOnMe-NextJS" "UNREACHABLE - $($_.Exception.Message)"
    }
}

# Only worth checking the public path if the local app is confirmed healthy -
# otherwise a failure here is just downstream noise from the local problem
# already being handled above.
if ($localHealthy) {
    try {
        Invoke-WebRequest -Uri "https://alleyesonme.cc/api/health" -TimeoutSec 15 -UseBasicParsing -ErrorAction Stop | Out-Null
        Log "Public domain OK"
    } catch {
        RestartTarget "Cloudflared" "PUBLIC DOMAIN UNREACHABLE (app is healthy locally) - $($_.Exception.Message)"
    }
}
