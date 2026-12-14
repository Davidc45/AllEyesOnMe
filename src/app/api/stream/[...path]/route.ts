import { NextRequest } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { sendDiscordMessage } from "@/lib/discord";

const MEDIAMTX_BASE = "http://127.0.0.1:8888/desk";
const VISITOR_COOLDOWN_MS = 20 * 60 * 1000; // don't re-notify the same IP too often
const seenVisitors = new Map<string, number>();

// Notification mutelist: one IP per line in logs/muted-ips.txt (# comments and
// blank lines ignored). Read at runtime with a short cache, so muting a new
// spammer is just adding a line to that file - no rebuild/redeploy needed.
const MUTED_FILE = path.join(process.cwd(), "logs", "muted-ips.txt");
const MUTE_CACHE_TTL_MS = 60 * 1000;
let mutedCache: { ips: Set<string>; at: number } = { ips: new Set(), at: 0 };

async function isMuted(ip: string): Promise<boolean> {
  const now = Date.now();
  if (now - mutedCache.at > MUTE_CACHE_TTL_MS) {
    try {
      const raw = await readFile(MUTED_FILE, "utf8");
      const ips = new Set(
        raw
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l && !l.startsWith("#"))
      );
      mutedCache = { ips, at: now };
    } catch {
      // no file / unreadable - keep the last-known list, just refresh the clock
      mutedCache = { ips: mutedCache.ips, at: now };
    }
  }
  return mutedCache.ips.has(ip);
}

// User-agents that are unambiguously automated: crawlers, HTTP libraries,
// headless browsers, link-preview unfurlers, and security scanners.
const BOT_UA_RE =
  /bot|crawl|spider|scrape|curl|wget|python|go-http|okhttp|axios|node-fetch|libwww|http[-_]?client|java\/|headless|phantom|puppeteer|playwright|slurp|facebookexternalhit|discordbot|slackbot|telegrambot|twitterbot|whatsapp|bingpreview|embedly|redditbot|semrush|ahrefs|mj12|dotbot|petalbot|bytespider|gptbot|claudebot|ccbot|perplexity|amazonbot|yandex|duckduck|archive\.org|ia_archiver|masscan|zgrab|censys|shodan/i;
// A genuine browser engine token — its absence means "not a browser".
const BROWSER_UA_RE = /Mozilla|AppleWebKit|Gecko|Chrome|Safari|Firefox|Edg|OPR|Opera/i;

type GeoInfo = {
  place: string; // "City, Region, Country" or ""
  network: string; // org / ISP
  mobile: boolean;
  proxy: boolean;
  hosting: boolean; // datacenter / hosting provider
  ok: boolean; // lookup succeeded
  isPrivate: boolean; // RFC1918 / loopback (David on the LAN)
};

function isPrivateIp(ip: string): boolean {
  return (
    ip === "unknown" ||
    ip === "::1" ||
    ip.startsWith("127.") ||
    ip.startsWith("10.") ||
    ip.startsWith("192.168.") ||
    ip.startsWith("::ffff:127.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(ip)
  );
}

// Best-effort city/network lookup. Keyless (ip-api.com, HTTP-only free tier),
// timed out, and never allowed to throw.
async function lookupGeo(ip: string): Promise<GeoInfo> {
  const base: GeoInfo = {
    place: "",
    network: "",
    mobile: false,
    proxy: false,
    hosting: false,
    ok: false,
    isPrivate: false,
  };
  if (isPrivateIp(ip)) return { ...base, isPrivate: true };
  try {
    const res = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,country,regionName,city,isp,org,mobile,proxy,hosting`,
      { cache: "no-store", signal: AbortSignal.timeout(4000) }
    );
    const d = await res.json();
    if (d.status !== "success") return base;
    return {
      place: [d.city, d.regionName, d.country].filter(Boolean).join(", "),
      network: d.org || d.isp || "unknown network",
      mobile: !!d.mobile,
      proxy: !!d.proxy,
      hosting: !!d.hosting,
      ok: true,
      isPrivate: false,
    };
  } catch {
    return base;
  }
}

// Human-readable "Browser · OS" from a UA, falling back to the raw UA (trimmed)
// when it isn't a recognizable browser - that raw string is usually the tell.
function prettyClient(ua: string): string {
  if (!ua.trim()) return "(no user-agent)";
  const os = /iPhone|iPad|iOS/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Mac OS X|Macintosh/.test(ua)
        ? "macOS"
        : /Windows/.test(ua)
          ? "Windows"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : "";
  const label = [browser, os].filter(Boolean).join(" · ");
  return label || ua.slice(0, 90);
}

type Verdict = { label: string; reasons: string[] };

// Stateless heuristic from the request signature. Weighted so a real person on
// a residential browser scores 0 (never a false "bot"), while known crawlers,
// non-browser clients, and datacenter IPs escalate.
function classifyViewer(ua: string, geo: GeoInfo, hasFetchMeta: boolean): Verdict {
  const reasons: string[] = [];
  let score = 0;

  if (!ua.trim()) {
    score += 3;
    reasons.push("no user-agent");
  } else if (BOT_UA_RE.test(ua)) {
    score += 4;
    reasons.push("known bot/crawler UA");
  } else if (!BROWSER_UA_RE.test(ua)) {
    score += 3;
    reasons.push("non-browser client");
  }

  if (geo.hosting) {
    score += 3;
    reasons.push("datacenter/hosting IP");
  }
  if (geo.proxy) {
    score += 1;
    reasons.push("proxy/VPN");
  }
  // Real HLS players (hls.js/browser) send Sec-Fetch-*; a plain HTTP client won't.
  if (ua.trim() && BROWSER_UA_RE.test(ua) && !BOT_UA_RE.test(ua) && !hasFetchMeta) {
    score += 1;
    reasons.push("no Sec-Fetch headers");
  }
  // A mobile carrier network is almost always a real person on a phone.
  if (geo.mobile) score -= 1;

  if (score >= 4) return { label: "🤖 Likely bot / scraper", reasons };
  if (score >= 2) return { label: "❓ Suspicious — could be a bot", reasons };
  return {
    label: "✅ Likely a real person",
    reasons: reasons.length ? reasons : ["browser + residential network"],
  };
}

async function notifyNewViewer(ip: string, ua: string, hasFetchMeta: boolean) {
  if (await isMuted(ip)) return; // suppressed spammer - no ping at all

  const now = Date.now();
  const last = seenVisitors.get(ip);
  if (last && now - last < VISITOR_COOLDOWN_MS) return;
  seenVisitors.set(ip, now);

  const geo = await lookupGeo(ip);
  const verdict = classifyViewer(ua, geo, hasFetchMeta);

  const lines: string[] = [verdict.label, "👀 New live-feed viewer"];
  if (geo.isPrivate) {
    lines.push("🏠 local / private network");
  } else {
    if (geo.place) lines.push(`📍 ${geo.place}`);
    if (geo.network) lines.push(`🏢 ${geo.network}`);
    const flags = [
      geo.mobile ? "📱 mobile" : null,
      geo.proxy ? "🕵️ proxy/VPN" : null,
      geo.hosting ? "🖥️ datacenter" : null,
    ]
      .filter(Boolean)
      .join(" · ");
    if (flags) lines.push(flags);
  }
  lines.push(`🧭 ${prettyClient(ua)}`);
  lines.push(`🌐 ${ip}`);
  lines.push(`— ${verdict.reasons.join(" · ")}`);

  await sendDiscordMessage(lines.join("\n"));
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const search = req.nextUrl.search; // includes the leading "?" if present
  const upstreamUrl = `${MEDIAMTX_BASE}/${path.join("/")}${search}`;

  if (path.join("/") === "index.m3u8") {
    // cf-connecting-ip is Cloudflare's authoritative client IP; fall back to
    // the first x-forwarded-for hop (e.g. the Tailscale funnel path).
    const ip =
      req.headers.get("cf-connecting-ip")?.trim() ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";
    const ua = req.headers.get("user-agent") ?? "";
    // Browsers set Sec-Fetch-* on fetch/XHR (what hls.js uses); bare HTTP clients don't.
    const hasFetchMeta = !!(
      req.headers.get("sec-fetch-mode") || req.headers.get("sec-fetch-site")
    );
    // fire-and-forget - never let the notification slow/fail the stream response
    void notifyNewViewer(ip, ua, hasFetchMeta);
  }

  const upstreamRes = await fetch(upstreamUrl, { cache: "no-store" });

  if (!upstreamRes.ok) {
    return new Response(null, { status: upstreamRes.status });
  }

  const contentType =
    upstreamRes.headers.get("content-type") ?? "application/octet-stream";

  return new Response(upstreamRes.body, {
    status: 200,
    headers: {
      "content-type": contentType,
      "cache-control": "no-store",
    },
  });
}
