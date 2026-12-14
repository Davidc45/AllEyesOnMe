import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const STALE_AFTER_MS = 30000;
const MAX_VIDEO_ID_ATTEMPTS = 4;
const VIDEO_ID_RETRY_MS = 15000;
const QUOTA_BACKOFF_MS = 6 * 60 * 60 * 1000; // don't retry-search for 6h after a quota error

const CACHE_PATH = path.join(process.cwd(), "logs", "video-id-cache.json");

type NowPlayingState = {
  title: string;
  artist: string;
  album: string;
  playbackStatus: string;
  positionSeconds: number;
  updatedAt: number;
  videoId: string | null;
  videoIdAttempts: number;
  videoIdLastAttempt: number;
};

let state: NowPlayingState | null = null;
let quotaExceededAt: number | null = null;

function loadCache(): Record<string, string> {
  try {
    return JSON.parse(fs.readFileSync(CACHE_PATH, "utf-8"));
  } catch {
    return {};
  }
}

function saveToCache(key: string, videoId: string) {
  try {
    const cache = loadCache();
    cache[key] = videoId;
    fs.mkdirSync(path.dirname(CACHE_PATH), { recursive: true });
    fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2));
  } catch (err) {
    console.error("[now-playing] failed to write video-id cache:", err);
  }
}

function cacheKey(title: string, artist: string) {
  return `${title}::${artist}`;
}

async function resolveVideoId(title: string, artist: string): Promise<string | null> {
  const key = cacheKey(title, artist);
  const cached = loadCache()[key];
  if (cached) return cached;

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    console.error("[now-playing] YOUTUBE_API_KEY not set");
    return null;
  }

  const query = encodeURIComponent(`${title} ${artist}`);
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=1&q=${query}&key=${apiKey}`;

  try {
    const res = await fetch(url);
    if (!res.ok) {
      const body = await res.text();
      if (res.status === 429 || body.includes("quotaExceeded") || body.includes("Quota exceeded")) {
        quotaExceededAt = Date.now();
        console.error(`[now-playing] YouTube search quota exceeded - backing off for 6h`);
      } else {
        console.error(
          `[now-playing] YouTube search failed for "${title}" - "${artist}": ${res.status} ${body.slice(0, 300)}`
        );
      }
      return null;
    }
    const data = await res.json();
    const videoId = data.items?.[0]?.id?.videoId ?? null;
    if (videoId) {
      saveToCache(key, videoId);
    } else {
      console.error(`[now-playing] YouTube search returned no results for "${title}" - "${artist}"`);
    }
    return videoId;
  } catch (err) {
    console.error(`[now-playing] YouTube search error for "${title}" - "${artist}":`, err);
    return null;
  }
}

export async function GET() {
  if (!state || Date.now() - state.updatedAt > STALE_AFTER_MS) {
    return NextResponse.json({ playing: false });
  }

  const elapsedSeconds =
    state.playbackStatus === "Playing" ? (Date.now() - state.updatedAt) / 1000 : 0;

  return NextResponse.json({
    playing: state.playbackStatus === "Playing",
    title: state.title,
    artist: state.artist,
    album: state.album,
    videoId: state.videoId,
    positionSeconds: Math.round(state.positionSeconds + elapsedSeconds),
  });
}

export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.NOW_PLAYING_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  if (typeof body.title !== "string" || typeof body.playbackStatus !== "string") {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const title = body.title;
  const artist = typeof body.artist === "string" ? body.artist : "";
  const isNewTrack = !state || state.title !== title || state.artist !== artist;

  const cachedVideoId = loadCache()[cacheKey(title, artist)] ?? null;
  const prevVideoId = isNewTrack ? cachedVideoId : (state?.videoId ?? cachedVideoId);
  const prevAttempts = isNewTrack ? 0 : (state?.videoIdAttempts ?? 0);
  const prevLastAttempt = isNewTrack ? 0 : (state?.videoIdLastAttempt ?? 0);

  const inQuotaBackoff = quotaExceededAt !== null && Date.now() - quotaExceededAt < QUOTA_BACKOFF_MS;

  // retry a failed search a few times, spaced out, rather than giving up
  // forever after one transient failure - but never retry while we already
  // know today's quota is blown, and always trust an already-cached id
  const shouldRetry =
    !prevVideoId &&
    !inQuotaBackoff &&
    prevAttempts < MAX_VIDEO_ID_ATTEMPTS &&
    Date.now() - prevLastAttempt > VIDEO_ID_RETRY_MS;
  const shouldResolve = !prevVideoId && (isNewTrack || shouldRetry) && !inQuotaBackoff;

  state = {
    title,
    artist,
    album: typeof body.album === "string" ? body.album : "",
    playbackStatus: body.playbackStatus,
    positionSeconds: typeof body.positionSeconds === "number" ? body.positionSeconds : 0,
    updatedAt: Date.now(),
    videoId: prevVideoId,
    videoIdAttempts: shouldResolve ? prevAttempts + 1 : prevAttempts,
    videoIdLastAttempt: shouldResolve ? Date.now() : prevLastAttempt,
  };

  if (shouldResolve) {
    resolveVideoId(title, artist).then((videoId) => {
      if (state && state.title === title && state.artist === artist) {
        state.videoId = videoId;
      }
    });
  }

  return NextResponse.json({ ok: true });
}
