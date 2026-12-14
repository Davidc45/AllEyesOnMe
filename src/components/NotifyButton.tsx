"use client";

import { useEffect, useState } from "react";

type Status = "idle" | "subscribed" | "unsupported" | "denied" | "loading";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

export default function NotifyButton() {
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setStatus("unsupported");
      return;
    }
    if (Notification.permission === "denied") {
      setStatus("denied");
      return;
    }
    navigator.serviceWorker.getRegistration().then(async (reg) => {
      const existing = await reg?.pushManager.getSubscription();
      if (existing) setStatus("subscribed");
    });
  }, []);

  async function subscribe() {
    setStatus("loading");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus("denied");
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!publicKey) {
        setStatus("unsupported");
        return;
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
      });

      await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub),
      });

      setStatus("subscribed");
    } catch {
      setStatus("idle");
    }
  }

  if (status === "unsupported") return null;

  if (status === "subscribed") {
    return (
      <span className="font-mono text-[11px] text-muted">
        ✓ you&rsquo;ll be notified when live
      </span>
    );
  }

  return (
    <button
      onClick={subscribe}
      disabled={status === "loading" || status === "denied"}
      className="flex items-center gap-1.5 border border-line px-3 py-1.5 text-[11px] text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-40 sm:text-xs"
    >
      <span className="text-accent">◉</span>
      {status === "denied"
        ? "notifications blocked"
        : status === "loading"
          ? "…"
          : "notify me when david's live next!"}
    </button>
  );
}
