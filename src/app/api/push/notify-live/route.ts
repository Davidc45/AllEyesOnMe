import { NextRequest, NextResponse } from "next/server";
import { notifyAllLive } from "@/lib/push-subscriptions";

export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CONTROL_PASSWORD}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const result = await notifyAllLive(
    "David's live now",
    "The desk-cam is up - come say hi or ask the chatbot something."
  );

  return NextResponse.json({ ok: true, ...result });
}
