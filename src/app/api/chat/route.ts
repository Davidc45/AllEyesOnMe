import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { BIO_SYSTEM_PROMPT, PROJECTS } from "@/lib/bot-context";
import { appendTranscript } from "@/lib/transcripts";

const client = new Anthropic();

const RATE_LIMIT_MAX = 15;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const rateLimits = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimits.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimits.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }

  if (entry.count >= RATE_LIMIT_MAX) return true;

  entry.count += 1;
  return false;
}

async function fetchReadme(owner: string, repo: string): Promise<string> {
  try {
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, {
      headers: { Accept: "application/vnd.github.raw+json" },
    });
    if (!res.ok) return `(could not fetch README for ${owner}/${repo}: ${res.status})`;
    const text = await res.text();
    return text.slice(0, 8000);
  } catch (err) {
    return `(error fetching README: ${err instanceof Error ? err.message : String(err)})`;
  }
}

type NotionRichText = { plain_text: string };
type NotionBlock = { type: string; [key: string]: unknown };

function notionBlockToText(block: NotionBlock): string | null {
  if (block.type === "divider") return "---";
  const data = block[block.type] as { rich_text?: NotionRichText[] } | undefined;
  const richText = data?.rich_text;
  if (!richText || richText.length === 0) return null;

  const text = richText.map((rt) => rt.plain_text).join("");
  if (block.type === "bulleted_list_item" || block.type === "numbered_list_item") {
    return `- ${text}`;
  }
  if (block.type.startsWith("heading_")) return `## ${text}`;
  return text;
}

async function fetchNotionSnapshot(): Promise<string> {
  const apiKey = process.env.NOTION_API_KEY;
  const pageId = process.env.NOTION_SNAPSHOT_PAGE_ID;
  if (!apiKey || !pageId) return "(current-status snapshot isn't configured)";

  try {
    const res = await fetch(
      `https://api.notion.com/v1/blocks/${pageId}/children?page_size=100`,
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Notion-Version": "2022-06-28",
        },
        cache: "no-store",
      }
    );
    if (!res.ok) return `(could not fetch current status right now: ${res.status})`;

    const data = await res.json();
    const lines = (data.results as NotionBlock[])
      .map(notionBlockToText)
      .filter((line): line is string => line !== null);

    return lines.join("\n").slice(0, 4000) || "(status snapshot appears empty)";
  } catch (err) {
    return `(error fetching current status: ${err instanceof Error ? err.message : String(err)})`;
  }
}

const getCurrentStatus = betaZodTool({
  name: "get_current_status",
  description:
    "Get a live snapshot of what David is currently working on right now, in this specific session - pulled fresh from his own tracking, not a static summary.",
  inputSchema: z.object({}),
  run: fetchNotionSnapshot,
});

const listProjects = betaZodTool({
  name: "list_projects",
  description: "List David's featured projects with short descriptions.",
  inputSchema: z.object({}),
  run: async () =>
    JSON.stringify(PROJECTS.map(({ name, description }) => ({ name, description }))),
});

const getProjectDetails = betaZodTool({
  name: "get_project_details",
  description:
    "Get detailed, in-depth content about one of David's projects, for answering detailed questions about it.",
  inputSchema: z.object({
    name: z.string().describe("The project name, exactly as returned by list_projects"),
  }),
  run: async ({ name }) => {
    const project = PROJECTS.find((p) => p.name.toLowerCase() === name.toLowerCase());
    if (!project) return `No project found matching "${name}".`;
    if (project.details) return project.details;
    if (project.repoOwner && project.repoName) {
      return fetchReadme(project.repoOwner, project.repoName);
    }
    return `No further detail available for "${name}" beyond its description.`;
  },
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many messages - please try again later." },
      { status: 429 }
    );
  }

  const body = await req.json();
  const messages = body.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: "invalid messages" }, { status: 400 });
  }

  try {
    const finalMessage = await client.beta.messages.toolRunner({
      model: "claude-opus-5",
      max_tokens: 1024,
      system: BIO_SYSTEM_PROMPT,
      tools: [getCurrentStatus, listProjects, getProjectDetails],
      messages,
    });

    const reply = finalMessage.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n");

    const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");
    if (lastUserMessage) {
      appendTranscript({
        timestamp: Date.now(),
        question:
          typeof lastUserMessage.content === "string"
            ? lastUserMessage.content
            : JSON.stringify(lastUserMessage.content),
        answer: reply,
      });
    }

    return NextResponse.json({ reply });
  } catch (err) {
    console.error("[chat]", err);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
