"use client";

import { useEffect, useState } from "react";

type TranscriptEntry = {
  timestamp: number;
  question: string;
  answer: string;
};

export default function ControlPage() {
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [notifyStatus, setNotifyStatus] = useState<string | null>(null);

  async function notifyLive() {
    setNotifyStatus("Sending…");
    try {
      const res = await fetch("/api/push/notify-live", {
        method: "POST",
        headers: { Authorization: `Bearer ${password}` },
      });
      const data = await res.json();
      setNotifyStatus(
        res.ok ? `Notified ${data.remaining} subscriber(s)` : (data.error ?? "Failed")
      );
    } catch {
      setNotifyStatus("Couldn't reach the server.");
    }
  }

  useEffect(() => {
    const saved = sessionStorage.getItem("control_password");
    if (saved) {
      setPassword(saved);
      void load(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function load(pw: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/control/transcripts", {
        headers: { Authorization: `Bearer ${pw}` },
      });
      if (!res.ok) {
        setError("Incorrect password.");
        setAuthed(false);
        sessionStorage.removeItem("control_password");
        return;
      }
      const data = await res.json();
      setTranscripts(data.transcripts);
      setAuthed(true);
      sessionStorage.setItem("control_password", pw);
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setLoading(false);
    }
  }

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center px-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void load(password);
          }}
          className="flex w-full max-w-xs flex-col gap-3 rounded-sm border border-line bg-panel p-4"
        >
          <span className="font-display text-xs font-bold tracking-widest text-accent">
            CONTROL&nbsp;ACCESS
          </span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoFocus
            className="bg-transparent border-b border-line px-1 py-2 text-sm text-foreground outline-none placeholder:text-muted"
          />
          {error && <span className="text-xs text-accent">{error}</span>}
          <button
            type="submit"
            disabled={loading || !password}
            className="rounded-sm border border-line px-3 py-2 text-xs text-accent transition-colors hover:border-accent disabled:opacity-40"
          >
            {loading ? "Checking…" : "Enter"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col gap-4 px-5 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-line bg-panel p-3">
        <span className="font-display text-xs font-bold tracking-widest text-accent">
          I&rsquo;M&nbsp;LIVE
        </span>
        <div className="flex items-center gap-3">
          {notifyStatus && <span className="text-xs text-muted">{notifyStatus}</span>}
          <button
            onClick={notifyLive}
            className="rounded-sm border border-line px-3 py-1.5 text-xs text-accent transition-colors hover:border-accent"
          >
            Notify subscribers
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className="font-display text-xs font-bold tracking-widest text-accent">
          CHAT&nbsp;TRANSCRIPTS
        </span>
        <span className="text-xs text-muted">{transcripts.length} logged</span>
      </div>

      {transcripts.length === 0 && (
        <p className="text-sm text-muted">No conversations logged yet.</p>
      )}

      <div className="flex flex-col gap-3">
        {transcripts.map((t, i) => (
          <div key={i} className="rounded-sm border border-line bg-panel p-3 text-sm">
            <div className="mb-2 text-[11px] text-muted">
              {new Date(t.timestamp).toLocaleString()}
            </div>
            <div className="mb-2">
              <span className="text-accent">{"> "}</span>
              <span className="text-foreground">{t.question}</span>
            </div>
            <div className="whitespace-pre-wrap text-muted">
              <span className="text-accent">{"· "}</span>
              {t.answer}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
