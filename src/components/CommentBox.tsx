"use client";

import { useState } from "react";

export default function CommentBox() {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function send() {
    if (!message.trim() || status === "sending") return;
    setStatus("sending");
    setErrorMsg(null);
    try {
      const res = await fetch("/api/comment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Something went wrong.");
        setStatus("error");
        return;
      }
      setMessage("");
      setStatus("sent");
    } catch {
      setErrorMsg("Couldn't reach the server.");
      setStatus("error");
    }
  }

  return (
    <div className="flex w-full flex-col gap-2 border-t border-line bg-panel p-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-display text-[11px] font-bold tracking-[0.18em] text-accent">
          DIRECT&nbsp;MESSAGE
        </span>
        <span className="font-sans text-[11px] text-muted">goes straight to me</span>
      </div>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Name (optional)"
        className="border-b border-line bg-transparent px-1 py-1.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent"
      />
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Say hi, ask something, leave feedback…"
        rows={2}
        className="resize-none border-b border-line bg-transparent px-1 py-1.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent"
      />
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] text-muted">
          {status === "sent" && "✓ sent — thanks!"}
          {status === "error" && errorMsg}
        </span>
        <button
          onClick={send}
          disabled={status === "sending" || !message.trim()}
          className="border border-line px-3 py-1.5 text-xs text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
        >
          {status === "sending" ? "Sending…" : "Send"}
        </button>
      </div>
    </div>
  );
}
