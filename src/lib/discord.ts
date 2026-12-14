export async function sendDiscordMessage(content: string) {
  const url = process.env.DISCORD_WEBHOOK_URL;
  if (!url) {
    console.error("[discord] DISCORD_WEBHOOK_URL not set");
    return;
  }
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
    if (!res.ok) {
      console.error(`[discord] webhook failed: ${res.status} ${await res.text()}`);
    }
  } catch (err) {
    console.error("[discord] failed to send:", err);
  }
}
