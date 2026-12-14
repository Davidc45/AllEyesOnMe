import fs from "fs";
import path from "path";
import webpush, { PushSubscription } from "web-push";

const SUBS_PATH = path.join(process.cwd(), "logs", "push-subscriptions.json");

webpush.setVapidDetails(
  "mailto:davidcalderon4000@gmail.com",
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "",
  process.env.VAPID_PRIVATE_KEY || ""
);

function loadSubscriptions(): PushSubscription[] {
  try {
    return JSON.parse(fs.readFileSync(SUBS_PATH, "utf-8"));
  } catch {
    return [];
  }
}

function saveSubscriptions(subs: PushSubscription[]) {
  fs.mkdirSync(path.dirname(SUBS_PATH), { recursive: true });
  fs.writeFileSync(SUBS_PATH, JSON.stringify(subs, null, 2));
}

export function addSubscription(sub: PushSubscription) {
  const subs = loadSubscriptions();
  if (!subs.some((s) => s.endpoint === sub.endpoint)) {
    subs.push(sub);
    saveSubscriptions(subs);
  }
}

export async function notifyAllLive(title: string, body: string) {
  const subs = loadSubscriptions();
  const payload = JSON.stringify({ title, body });
  const stillValid: PushSubscription[] = [];

  for (const sub of subs) {
    try {
      await webpush.sendNotification(sub, payload);
      stillValid.push(sub);
    } catch (err) {
      const statusCode = (err as { statusCode?: number }).statusCode;
      if (statusCode !== 404 && statusCode !== 410) {
        // real transient error (not "subscription gone") - keep it for next time
        stillValid.push(sub);
      }
      console.error("[push] failed to notify a subscriber:", statusCode ?? err);
    }
  }

  // drop subscriptions the push service told us are gone (404/410)
  saveSubscriptions(stillValid);
  return { sent: subs.length, remaining: stillValid.length };
}
