import { NextRequest, NextResponse } from "next/server";
import { addSubscription } from "@/lib/push-subscriptions";

export async function POST(req: NextRequest) {
  const body = await req.json();
  if (!body?.endpoint || !body?.keys) {
    return NextResponse.json({ error: "invalid subscription" }, { status: 400 });
  }

  addSubscription(body);
  return NextResponse.json({ ok: true });
}
