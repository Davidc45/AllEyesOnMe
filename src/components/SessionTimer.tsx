"use client";

import { useEffect, useState } from "react";

const REFETCH_MS = 30000;

function formatElapsed(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const hh = String(hours).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");

  return days > 0 ? `${days}d ${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss}`;
}

export default function SessionTimer() {
  const [readyTime, setReadyTime] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchReadyTime() {
      try {
        const res = await fetch("/api/session", { cache: "no-store" });
        const data = await res.json();
        if (!cancelled) {
          setReadyTime(data.readyTime ? new Date(data.readyTime).getTime() : null);
        }
      } catch {
        if (!cancelled) setReadyTime(null);
      }
    }

    fetchReadyTime();
    const refetchId = setInterval(fetchReadyTime, REFETCH_MS);
    const tickId = setInterval(() => setNow(Date.now()), 1000);
    setNow(Date.now());

    return () => {
      cancelled = true;
      clearInterval(refetchId);
      clearInterval(tickId);
    };
  }, []);

  if (!readyTime || !now) return null;

  return (
    <>
      <span className="hidden text-line sm:inline">·</span>
      <span className="hidden text-muted sm:inline">studying for</span>
      <span className="tabular-nums text-foreground">{formatElapsed(now - readyTime)}</span>
    </>
  );
}
