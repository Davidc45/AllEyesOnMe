"use client";

import { useEffect, useRef, useState } from "react";

const POLL_MS = 5000;
const RESYNC_MS = 10000;

type State = {
  playing: boolean;
  title?: string;
  artist?: string;
  videoId?: string | null;
  positionSeconds?: number;
};

type YTPlayer = {
  destroy?: () => void;
  loadVideoById: (videoId: string, startSeconds: number) => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
};

declare global {
  interface Window {
    YT: {
      Player: new (
        el: HTMLElement,
        opts: {
          playerVars: Record<string, number>;
          events?: { onReady?: (e: { target: YTPlayer }) => void };
        }
      ) => YTPlayer;
    };
    onYouTubeIframeAPIReady: () => void;
  }
}

export default function NowPlaying() {
  const [state, setState] = useState<State>({ playing: false });
  const [listening, setListening] = useState(false);
  const playerRef = useRef<YTPlayer | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      try {
        const res = await fetch("/api/now-playing", { cache: "no-store" });
        const data = await res.json();
        if (!cancelled) setState(data);
      } catch {
        if (!cancelled) setState({ playing: false });
      }
    }

    poll();
    const id = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  // identifies the actual track, independent of whether a videoId has
  // resolved yet - title/artist arrive immediately from the OS, videoId
  // can lag a bit (or briefly fail) behind a skip
  const trackKey = state.title && state.artist ? `${state.title}::${state.artist}` : null;

  // stop listening-along only once there's truly nothing left to show/play
  useEffect(() => {
    if (!state.playing || !trackKey) setListening(false);
  }, [state.playing, trackKey]);

  // create/replace the (hidden) player whenever we start listening or the
  // track changes - keyed on trackKey so a skip is always detected even if
  // the new song's videoId hasn't resolved yet by the time this runs
  useEffect(() => {
    if (!listening || !trackKey || !state.videoId) return;

    const videoId = state.videoId;
    const startSeconds = Math.max(0, Math.round(state.positionSeconds ?? 0));

    function createPlayer() {
      if (!containerRef.current) return;
      playerRef.current = new window.YT.Player(containerRef.current, {
        playerVars: { autoplay: 1 },
        events: {
          // loadVideoById (rather than videoId in the constructor + a later
          // seekTo) is what actually honors the start position reliably -
          // seekTo right at onReady tends to get silently ignored/reset.
          onReady: (e) => {
            e.target.loadVideoById(videoId, startSeconds);
          },
        },
      });
    }

    if (window.YT?.Player) {
      createPlayer();
    } else {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      document.body.appendChild(tag);
      window.onYouTubeIframeAPIReady = createPlayer;
    }

    // periodically re-seek to the latest known desktop position so a
    // visitor's playback doesn't quietly drift out of sync over time
    const resyncId = setInterval(() => {
      const latest = stateRef.current;
      if (latest.videoId === videoId && typeof latest.positionSeconds === "number") {
        playerRef.current?.seekTo(latest.positionSeconds, true);
      }
    }, RESYNC_MS);

    return () => {
      clearInterval(resyncId);
      playerRef.current?.destroy?.();
      playerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listening, trackKey, state.videoId]);

  const active = state.playing && !!state.title;
  const thumbnail =
    active && state.videoId
      ? `https://img.youtube.com/vi/${state.videoId}/mqdefault.jpg`
      : null;

  // Always render a docked status line beneath the feed — a live readout when
  // audio is playing, an idle strip otherwise. Keeps the command-bar structure.
  return (
    <div className="flex w-full items-center gap-3 border-t border-line bg-panel-2 px-3 py-2">
      <span className="hidden shrink-0 text-[9px] tracking-[0.2em] text-muted sm:block">
        AUDIO
      </span>
      <span className="hidden h-6 w-px shrink-0 bg-line sm:block" />

      {active ? (
        <>
          <div className="h-9 w-9 shrink-0 overflow-hidden border border-line bg-background">
            {thumbnail && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={thumbnail} alt="" className="h-full w-full object-cover" />
            )}
          </div>

          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-xs text-foreground sm:text-[13px]">{state.title}</div>
            {state.artist && (
              <div className="truncate text-[11px] text-muted">{state.artist}</div>
            )}
          </div>

          <button
            onClick={() => setListening((v) => !v)}
            disabled={!state.videoId}
            aria-label={listening ? "Stop listening along" : "Listen along"}
            className="flex shrink-0 items-center gap-1.5 border border-line px-2 py-1 text-[10px] tracking-wide text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
          >
            <span className={listening ? "text-accent" : "text-accent"}>
              {listening ? "❚❚" : "▶"}
            </span>
            <span className="hidden sm:inline">{listening ? "SYNCED" : "LISTEN ALONG"}</span>
          </button>
        </>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-2 text-[11px] text-muted">
          <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-line-bright" />
          <span className="truncate">idle — nothing on the desk speakers</span>
        </div>
      )}

      <div ref={containerRef} className="absolute h-px w-px overflow-hidden opacity-0" />
    </div>
  );
}
