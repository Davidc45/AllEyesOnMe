import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

// The "studying for" timer is bound ENTIRELY to the study session marked by
// feed-on.ps1 / feed-off.ps1 - never to the camera. feed-on writes this file
// at session start; feed-off deletes it. Reading a local file is immune to the
// flaky Wi-Fi / camera reconnects that used to reset the timer (those reset
// MediaMTX's own readyTime, which is why we no longer look at it), and the
// timer keeps counting through any stream outage while the session is active.
// No active session file -> readyTime null -> the header shows plain "LIVE"
// with no timer.
const SESSION_FILE = path.join(process.cwd(), "logs", "session-start.txt");

export async function GET() {
  try {
    const raw = (await readFile(SESSION_FILE, "utf8")).trim();
    const ms = Date.parse(raw);
    if (!Number.isNaN(ms)) {
      return NextResponse.json({ readyTime: new Date(ms).toISOString() });
    }
  } catch {
    // no session file (or unreadable) - fall through to "no active session"
  }
  return NextResponse.json({ readyTime: null });
}
