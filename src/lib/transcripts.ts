import fs from "fs";
import path from "path";

const TRANSCRIPTS_PATH = path.join(process.cwd(), "logs", "chat-transcripts.jsonl");

export type TranscriptEntry = {
  timestamp: number;
  question: string;
  answer: string;
};

export function appendTranscript(entry: TranscriptEntry) {
  try {
    fs.mkdirSync(path.dirname(TRANSCRIPTS_PATH), { recursive: true });
    fs.appendFileSync(TRANSCRIPTS_PATH, JSON.stringify(entry) + "\n");
  } catch (err) {
    console.error("[transcripts] failed to write:", err);
  }
}

export function readTranscripts(limit = 200): TranscriptEntry[] {
  try {
    const raw = fs.readFileSync(TRANSCRIPTS_PATH, "utf-8");
    const lines = raw.trim().split("\n").filter(Boolean);
    return lines
      .slice(-limit)
      .map((line) => JSON.parse(line) as TranscriptEntry)
      .reverse();
  } catch {
    return [];
  }
}
