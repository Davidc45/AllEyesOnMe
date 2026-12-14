import { NextResponse } from "next/server";

const MEDIAMTX_BASE = "http://127.0.0.1:8888/desk";
const STALE_AFTER_MS = 15000;

export async function GET() {
  try {
    const masterRes = await fetch(`${MEDIAMTX_BASE}/index.m3u8`, { cache: "no-store" });
    if (!masterRes.ok) {
      return NextResponse.json(
        { ok: false, reason: `master playlist returned ${masterRes.status}` },
        { status: 503 }
      );
    }

    const masterText = await masterRes.text();
    const mediaPlaylistLine = masterText
      .split("\n")
      .find((line) => line.trim() && !line.startsWith("#"));

    if (!mediaPlaylistLine) {
      return NextResponse.json(
        { ok: false, reason: "no media playlist referenced in master" },
        { status: 503 }
      );
    }

    const mediaRes = await fetch(`${MEDIAMTX_BASE}/${mediaPlaylistLine.trim()}`, {
      cache: "no-store",
    });
    if (!mediaRes.ok) {
      return NextResponse.json(
        { ok: false, reason: `media playlist returned ${mediaRes.status}` },
        { status: 503 }
      );
    }

    const mediaText = await mediaRes.text();
    const dateTimeMatches = [...mediaText.matchAll(/#EXT-X-PROGRAM-DATE-TIME:(\S+)/g)];
    const lastMatch = dateTimeMatches.at(-1);

    if (!lastMatch) {
      return NextResponse.json(
        { ok: false, reason: "no EXT-X-PROGRAM-DATE-TIME found in playlist" },
        { status: 503 }
      );
    }

    const lastSegmentAgeMs = Date.now() - new Date(lastMatch[1]).getTime();
    const healthy = lastSegmentAgeMs < STALE_AFTER_MS;

    return NextResponse.json(
      { ok: healthy, lastSegmentAgeMs },
      { status: healthy ? 200 : 503 }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, reason: err instanceof Error ? err.message : String(err) },
      { status: 503 }
    );
  }
}
