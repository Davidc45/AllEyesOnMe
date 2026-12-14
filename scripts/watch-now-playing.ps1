# Endpoint and shared secret live outside source control. They come from
# now-playing.config.ps1 next to this script (gitignored; copy
# now-playing.config.example.ps1 to start), or from the AEOM_NOW_PLAYING_URL /
# AEOM_NOW_PLAYING_SECRET environment variables.
$LaptopUrl = $env:AEOM_NOW_PLAYING_URL
$Secret = $env:AEOM_NOW_PLAYING_SECRET
$configPath = Join-Path $PSScriptRoot "now-playing.config.ps1"
if (Test-Path $configPath) { . $configPath }
if (-not $LaptopUrl -or -not $Secret) {
    Write-Error "Missing endpoint or secret. Create $configPath (see now-playing.config.example.ps1) or set AEOM_NOW_PLAYING_URL and AEOM_NOW_PLAYING_SECRET."
    exit 1
}
$PollSeconds = 5

Add-Type -AssemblyName System.Runtime.WindowsRuntime

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $PSItem.Name -eq 'AsTask' -and $PSItem.GetParameters().Count -eq 1 -and $PSItem.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

function Await($WinRtTask, $ResultType) {
    $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
    $task = $asTask.Invoke($null, @($WinRtTask))
    $task.Wait(-1) | Out-Null
    return $task.Result
}

[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime] | Out-Null
[Windows.Media.Control.GlobalSystemMediaTransportControlsSession, Windows.Media.Control, ContentType=WindowsRuntime] | Out-Null

Write-Output "Watching now-playing. Ctrl+C to stop."

while ($true) {
    try {
        $managerOp = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()
        $manager = Await $managerOp ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
        $session = $manager.GetCurrentSession()

        if ($session) {
            $propsOp = $session.TryGetMediaPropertiesAsync()
            $props = Await $propsOp ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
            $playback = $session.GetPlaybackInfo()
            $timeline = $session.GetTimelineProperties()

            # Position/LastUpdatedTime is just a snapshot - the app doesn't
            # report it every second, only on play/pause/seek. Extrapolate
            # forward to what the position actually is right now.
            $rawPosition = $timeline.Position.TotalSeconds
            $isPlaying = $playback.PlaybackStatus.ToString() -eq "Playing"
            if ($isPlaying -and $timeline.LastUpdatedTime) {
                $sinceUpdate = (Get-Date) - $timeline.LastUpdatedTime.DateTime
                $currentPosition = $rawPosition + $sinceUpdate.TotalSeconds
            } else {
                $currentPosition = $rawPosition
            }

            $body = @{
                title = $props.Title
                artist = $props.Artist
                album = $props.AlbumTitle
                playbackStatus = $playback.PlaybackStatus.ToString()
                positionSeconds = $currentPosition
            } | ConvertTo-Json

            Invoke-RestMethod -Uri $LaptopUrl -Method Post -Body $body -ContentType "application/json" -Headers @{ Authorization = "Bearer $Secret" } -TimeoutSec 5 | Out-Null
            Write-Output "$(Get-Date -Format 'HH:mm:ss') posted: $($props.Title) - $($props.Artist) [$($playback.PlaybackStatus)] @ $([math]::Round($currentPosition))s (raw $([math]::Round($rawPosition))s)"
        }
    } catch {
        Write-Output "$(Get-Date -Format 'HH:mm:ss') error: $($PSItem.Exception.Message)"
    }

    Start-Sleep -Seconds $PollSeconds
}
