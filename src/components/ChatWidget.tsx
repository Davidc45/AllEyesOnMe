"use client";

import { useRef, useState } from "react";

type Message = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "What's David working on now?",
  "Tell me about Cora",
  "What's his strongest project?",
  "Is he open to roles?",
];

export default function ChatWidget() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  async function send(preset?: string) {
    const text = (preset ?? input).trim();
    if (!text || loading) return;

    const nextMessages: Message[] = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        return;
      }

      setMessages([...nextMessages, { role: "assistant", content: data.reply }]);
      requestAnimationFrame(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
      });
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-full min-h-[340px] w-full flex-col bg-panel">
      {/* panel header */}
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <span className="font-display text-[11px] font-bold tracking-[0.18em] text-accent">
          ASK&nbsp;ABOUT&nbsp;DAVID
        </span>
        <span className="border border-line px-1.5 py-0.5 text-[9px] tracking-widest text-muted">
          AI · BOT
        </span>
      </div>

      {/* transcript */}
      <div
        ref={listRef}
        className="tactical-scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3 text-sm"
      >
        {messages.length === 0 && (
          <div className="space-y-3">
            <p className="font-sans text-[13px] leading-relaxed text-foreground/85">
              David&rsquo;s a CS grad (Cal State Fullerton) job hunting for entry-level software
              engineering roles, working full-time while he does it. He&rsquo;s shipped production
              projects like Calderon Bulldogs, RentSignal, Cora, and Altitud, and right now
              he&rsquo;s running a structured self-study program while building a new portfolio
              project, Encore.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {SUGGESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => send(q)}
                  className="border border-line px-2 py-1 text-left text-[11px] text-muted transition-colors hover:border-accent hover:text-foreground"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`font-sans text-[13px] leading-relaxed ${
              m.role === "user" ? "text-foreground" : "text-muted"
            }`}
          >
            <span className="font-mono text-accent">{m.role === "user" ? "> " : "· "}</span>
            <span className="whitespace-pre-wrap">{m.content}</span>
          </div>
        ))}
        {loading && <div className="animate-pulse font-mono text-xs text-muted">thinking…</div>}
        {error && <div className="font-mono text-xs text-accent">{error}</div>}
      </div>

      {/* input row */}
      <div className="flex items-center gap-2 border-t border-line p-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") send();
          }}
          placeholder="Type a question…"
          className="flex-1 border-b border-line bg-transparent px-2 py-1.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent"
        />
        <button
          onClick={() => send()}
          disabled={loading || !input.trim()}
          className="shrink-0 border border-line px-3 py-1.5 text-xs text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
        >
          Send
        </button>
      </div>
    </div>
  );
}
