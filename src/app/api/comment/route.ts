import { NextRequest, NextResponse } from "next/server";
import { sendDiscordMessage } from "@/lib/discord";

const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const rateLimits = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimits.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimits.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  if (entry.count >= RATE_LIMIT_MAX) return true;

  entry.count += 1;
  return false;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many messages - please try again later." },
      { status: 429 }
    );
  }

  const body = await req.json();
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";

  if (!message || message.length > 1000) {
    return NextResponse.json({ error: "invalid message" }, { status: 400 });
  }

  const from = name ? name.slice(0, 60) : "anonymous visitor";
  await sendDiscordMessage(`💬 **New message from ${from}:**\n${message}`);

  return NextResponse.json({ ok: true });
}
