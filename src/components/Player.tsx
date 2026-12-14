"use client";

import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";

const RETRY_DELAY_MS = 2000;
const OFFLINE_AFTER_MS = 15000; // only show "offline" after this much sustained failure

export default function Player() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [offline, setOffline] = useState(false);
  const [connecting, setConnecting] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const src = "/api/stream/index.m3u8";
    let hls: Hls | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let offlineTimer: ReturnType<typeof setTimeout> | null = null;
    let destroyed = false;

    function start() {
      if (destroyed) return;
      if (hls) hls.destroy();

      hls = new Hls({ lowLatencyMode: true, liveSyncDurationCount: 3 });
      hls.loadSource(src);
      hls.attachMedia(video!);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setConnecting(false);
        setOffline(false);
        if (offlineTimer) clearTimeout(offlineTimer);
        video!.play().catch(() => {
          // Some browsers still block this even when muted — that's fine,
          // the visible play button on the <video> controls covers it.
        });
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        console.error("[hls] FATAL", data.type, data.details, data);
        // Likely mid-startup (503) or a transient network hiccup — retry
        // rather than declaring offline on the first failure.
        if (!offlineTimer) {
          offlineTimer = setTimeout(() => {
            if (!destroyed) setOffline(true);
          }, OFFLINE_AFTER_MS);
        }
        retryTimer = setTimeout(start, RETRY_DELAY_MS);
      });
    }

    video.addEventListener("error", () => {
      console.error("[video element]", video.error?.code, video.error?.message);
    });

    start();

    return () => {
      destroyed = true;
      if (hls) hls.destroy();
      if (retryTimer) clearTimeout(retryTimer);
      if (offlineTimer) clearTimeout(offlineTimer);
    };
  }, []);

  return (
    <div className="relative aspect-video w-full overflow-hidden bg-black">
      {/* corner registration brackets — tactical framing */}
      <span className="pointer-events-none absolute left-0 top-0 z-20 h-5 w-5 border-l-2 border-t-2 border-accent/60" />
      <span className="pointer-events-none absolute right-0 top-0 z-20 h-5 w-5 border-r-2 border-t-2 border-accent/60" />
      <span className="pointer-events-none absolute bottom-0 left-0 z-20 h-5 w-5 border-b-2 border-l-2 border-accent/60" />
      <span className="pointer-events-none absolute bottom-0 right-0 z-20 h-5 w-5 border-b-2 border-r-2 border-accent/60" />

      {/* CAM01 status tag, embedded top-right */}
      <div className="pointer-events-none absolute right-2 top-2 z-20 flex items-center gap-1.5 border border-line bg-background/70 px-1.5 py-0.5 text-[9px] tracking-wider text-muted backdrop-blur-sm">
        <span
          className={`inline-block h-1.5 w-1.5 rounded-full ${
            offline ? "bg-muted" : "live-dot bg-accent"
          }`}
        />
        <span>{offline ? "CAM01 · OFFLINE" : "CAM01 · REC"}</span>
      </div>

      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        controls
        className="h-full w-full object-contain"
      />

      {(connecting || offline) && (
        <div className="flicker-in absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-background/92 text-center">
          {offline ? (
            <>
              <span className="font-display text-xs font-bold tracking-[0.2em] text-accent sm:text-sm">
                FEED OFFLINE
              </span>
              <span className="font-sans text-xs text-muted">not at the desk right now</span>
            </>
          ) : (
            <span className="font-display animate-pulse text-xs font-bold tracking-[0.2em] text-muted sm:text-sm">
              CONNECTING…
            </span>
          )}
        </div>
      )}
    </div>
  );
}