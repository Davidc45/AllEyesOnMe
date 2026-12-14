# All Eyes On Me

**Live at [alleyesonme.cc](https://alleyesonme.cc)**

My portfolio site, built around a live camera pointed at my desk. When I'm studying, you can watch it in real time, see how long the session has been running, listen along to whatever music I'm playing, and ask a chatbot about my work. Nothing is on Vercel or a managed platform: the whole thing runs on a Windows laptop I administer myself, as a set of supervised services.

## What's on the page

- **Live desk feed.** A low-latency HLS stream from a camera on my desk, with a session timer that counts up from when I sat down.
- **Listen along.** Shows what's playing on my desktop right now. Click it and a hidden YouTube player starts the same song at the same position and keeps in sync.
- **Ask about David.** A chat agent built on the Claude API with tool use. It can look up what I'm working on today, list my projects, and pull deeper detail on any of them.
- **Go-live notifications.** Visitors can opt in to a browser push notification when the feed comes on.
- **Leave a message.** A short contact form that lands in my Discord.

## Architecture

```
                   Internet
                      |
             Cloudflare Tunnel  (alleyesonme.cc -> localhost:3000, no open ports)
                      |
   +------------------+------------------------------------------+
   |  Windows laptop (everything runs as a Windows service)      |
   |                                                             |
   |  Next.js (next start) :3000                                 |
   |   ├─ /api/stream/*   proxies LL-HLS from MediaMTX           |
   |   ├─ /api/session    session timer anchor                   |
   |   ├─ /api/now-playing  receives desktop playback state      |
   |   ├─ /api/chat       Claude tool-use agent                  |
   |   └─ /api/health     checks the stream is actually fresh    |
   |                                                             |
   |  MediaMTX 127.0.0.1:8888  (RTSP -> LL-HLS, loopback only)   |
   |        ^                                                    |
   |        | RTSP over LAN                                      |
   |   desk camera                                               |
   |                                                             |
   |  watchdog.ps1  (Scheduled Task, every 5 min)                |
   +-------------------------------------------------------------+
                      ^
                      | Tailscale (private network), every 5s
                      |
   Desktop PC: watch-now-playing.ps1 reads the OS media session
```

## How the pieces work

### Video stream
The camera streams RTSP over the local network into [MediaMTX](https://github.com/bluenviron/mediamtx), which remuxes it to Low-Latency HLS. MediaMTX only listens on loopback. The browser never talks to it directly: a Next.js route handler proxies the playlists and segments, and forwards the query string untouched because LL-HLS uses a `?session=` parameter to pin a viewer to one stream session. On the client, hls.js plays it in low-latency mode, and the player only switches to an "offline" state after 15 seconds of sustained failure, so a brief hiccup doesn't flash an error.

### Session timer
The "studying for HH:MM:SS" timer originally used MediaMTX's report of how long the stream had been up. That was wrong: any camera reconnect or service restart reset it to zero, so an 8-hour session could read as 2 minutes. Now `feed-on.ps1` writes a timestamp file when I start a session and `feed-off.ps1` deletes it when I leave. The timer reads only that file, so it survives Wi-Fi drops and restarts.

### Listen along
A PowerShell script on my desktop reads Windows' system media session (SMTC), so it picks up any player, not one specific app. It posts title, artist and playback position over Tailscale every 5 seconds, authenticated with a shared secret. The server resolves a YouTube video ID with the YouTube Data API, caches every resolved ID to disk so a repeated song never costs a second search, and backs off for 6 hours if the free daily quota runs out.

### Chat agent
`/api/chat` uses the Anthropic SDK's Tool Runner, so Claude decides when to call tools and the SDK runs the loop. It has three tools:
- `get_current_status` reads my Notion tracking page live. The system prompt tells the model to translate my internal notes into plain language instead of quoting them.
- `list_projects` returns a short index of projects.
- `get_project_details` returns a hand-written write-up, or falls back to fetching the project's GitHub README.

The conversation lives in the browser, so the server is stateless. Requests are limited per IP. Every exchange is logged to a JSONL file and reviewable on a password-protected `/control` page.

### Viewer notifications
When someone loads the stream, the server sends me a Discord ping (once per IP every 20 minutes). It adds a rough location from an IP lookup and a quick guess at whether the viewer is a real person, suspicious, or a bot, based on the User-Agent, whether the IP belongs to a datacenter, and whether real-browser `Sec-Fetch-*` headers are present. The heuristic is weighted so a normal home browser never gets labeled a bot. IPs can be muted by adding them to a text file, with no redeploy.

### Keeping it running
- **NSSM** wraps Next.js and MediaMTX as Windows services so they start on boot; the Cloudflare Tunnel runs as its own service. Next.js runs `node.exe` directly rather than `npm`, because a batch file waits forever on a "Terminate batch job?" prompt when a service tries to stop it.
- **`watchdog.ps1`** runs every 5 minutes. It doesn't trust "service is Running", because NSSM's wrapper can report Running after the real process has died. Instead it calls `/api/health`, which reads the newest segment timestamp from the live playlist and fails if it's more than 15 seconds old. If something is really down, it kills the process and the wrapper and restarts the service, with a cooldown so it can't restart-loop. When the app is healthy locally but the public domain doesn't answer, it restarts the tunnel instead.
- **`feed-off.ps1` / `feed-on.ps1`** pause and resume the camera when I leave the desk. Pausing writes a flag file the watchdog respects, so it doesn't fight a deliberate pause.
- **`deploy.ps1`** runs stop, build, start in one command. It checks it can build before stopping anything, and if the build fails it leaves the service stopped rather than serving a half-built app.

## Deliberate tradeoffs

- **Self-hosted instead of serverless.** The camera, MediaMTX and the desktop media script all live on my own network, and a long-running process is a better fit for streaming than serverless functions.
- **Files instead of a database.** Runtime state (chat transcripts, the video ID cache, push subscriptions, watchdog markers) lives in a gitignored `logs/` folder. At this traffic level a database would add moving parts without solving a real problem.
- **No login.** It's a read-only portfolio, so everything is open except `/control`, which shows chat transcripts and sits behind a password. The chat and contact form are rate-limited per IP.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, hls.js, Anthropic SDK, web-push, MediaMTX, Cloudflare Tunnel, Tailscale, NSSM, PowerShell.

## Running it locally

```bash
npm install
cp .env.example .env.local   # fill in the keys you have
npm run dev
```

The page, chat and project sections work on their own. The video feed and listen-along need the camera, MediaMTX and the desktop script running, so without them the player shows its "feed offline" state, which is expected.

## Project structure

```
src/
├── app/
│   ├── page.tsx            the split-screen watch-and-chat homepage
│   ├── control/            password-gated transcript viewer
│   └── api/
│       ├── stream/         LL-HLS proxy + viewer notifications
│       ├── session/        session timer
│       ├── now-playing/    listen-along state + YouTube lookup
│       ├── chat/           Claude tool-use agent
│       ├── comment/        contact form -> Discord
│       ├── push/           go-live push notifications
│       └── health/         stream freshness check for the watchdog
├── components/             Player, NowPlaying, ChatWidget, CommandBar, ...
└── lib/                    bot context, Discord, push, transcript helpers
scripts/                    watchdog, deploy, feed on/off, now-playing watcher
```
