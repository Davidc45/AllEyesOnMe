import { NextRequest, NextResponse } from "next/server";
import { readTranscripts } from "@/lib/transcripts";

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CONTROL_PASSWORD}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  return NextResponse.json({ transcripts: readTranscripts() });
}
