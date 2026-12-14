export type Project = {
  name: string;
  description: string;
  // Either a live GitHub README fetch (repoOwner/repoName), or pre-written
  // rich content (details) - details takes priority when both are present,
  // since curated write-ups are more useful than a raw README.
  repoOwner?: string;
  repoName?: string;
  details?: string;
};

// Current-status is now a live tool call (see get_current_status in the chat
// route) reading directly from David's own Notion dashboard snapshot, rather
// than a static string here that would go stale.

export const PROJECTS: Project[] = [
  {
    name: "All Eyes On Me",
    description:
      "This site itself - a live, unmanned desk-cam with low-latency HLS streaming, an OS-level now-playing widget synced to YouTube Music, and this Q&A chatbot.",
    details: `All Eyes On Me - this portfolio site itself

What it is: a live, unmanned desk-cam site with low-latency HLS video, a "listen along" widget that mirrors whatever David's actually playing on his desktop in real time, and this chatbot - all running continuously on a Windows machine David administers himself, not a managed platform.

Architecture:
- The camera streams RTSP on the local network into MediaMTX, which remuxes it into Low-Latency HLS. Next.js proxies that output rather than exposing it directly, keeping the camera's own service loopback-only for security.
- The now-playing widget reads Windows' OS-level media session API directly (not a YouTube-Music-specific integration - it picks up whatever's actually playing) from a separate desktop machine, and posts it over a private Tailscale network to the server. A visitor can click "listen along" and a hidden YouTube player seeks to the live position and stays synced.
- This chatbot runs on the Claude API using tool use: it can pull David's live current-focus notes, list his projects, and fetch deep technical detail on any of them on demand, rather than working from a single static prompt.
- The whole stack runs as supervised Windows services with a watchdog that checks real health (not just "is the process alive") every few minutes and self-heals if something crashes - verified by literally killing services mid-session and confirming they recovered without help.
- Publicly reachable at alleyesonme.cc via Cloudflare Tunnel, so nothing about the camera or the internal network is ever exposed directly to the internet.

Why it's a good talking point: it's not a static portfolio template - it's a live, still-running system David built and operates end to end, including debugging real production issues (race conditions in a live video pipeline, OS-level API quirks, service supervision on Windows) as they came up. It demonstrates the same instincts as his other projects - defensive design, graceful degradation, and actually running the thing rather than just deploying it once.`,
  },
  {
    name: "Cora",
    description:
      "Cora (cora.fyi) - a production-deployed geospatial PWA for hyper-local incident awareness, with a synchronized map + feed. David led a 5-person team as full-stack engineer and team lead.",
    details: `CORA — Geospatial Community Awareness PWA (cora.fyi)
Full-Stack Engineer, Team Lead
Tech: TypeScript, React 19, Next.js 16, Tailwind v4, Supabase, PostgreSQL, PostGIS, Google Maps API, Vercel, Resend

- Led development of a production-deployed geospatial PWA featuring a synchronized map + feed for hyper-local incident awareness
- Architected Next.js App Router data flow with Supabase-backed queries to render map markers and filtered report feeds
- Implemented PostGIS geography(point, 4326) with GiST indexing to store and query spatial report data efficiently
- Designed and enforced Row Level Security policies across profiles, reports, votes, and storage for per-user write isolation
- Engineered security-definer SQL triggers + aggregate tables to expose public vote totals while keeping individual votes private
- Built a tiered trust model (guest to registered to phone-verified) gating report creation, voting, and commenting to reduce spam
- Integrated Supabase Storage with owner-scoped RLS for avatar and report image uploads
- Developed a status-based map marker system (unconfirmed/supported/disputed) driven by community consensus logic
- Implemented filtering by recency, category, status, and location search with shared state between feed and map views
- Configured email verification and password reset flows using Resend with a custom domain
- Deployed to Vercel with environment isolation, analytics, and PWA installability (dynamic manifest + iOS splash generation via Sharp)
- Led a 5-person cross-functional team, owning system architecture, database design, and release delivery
- Selected for the CSUF ECS Student Project Innovation Expo out of 300 teams (only 68 selected) - the team was not selected at first, but after an in-person pitch to the committee and department chair, they were re-evaluated and entered into the competition
- David and the team presented Cora at the 2026 ECS Expo, held at the end of the year - a live, fully functional published website shown to investors and industry professionals, which gained interest from Orange County council members about funding`,
  },
  {
    name: "RentSignal",
    description:
      "RentSignal (rent-signal.vercel.app) - a live rent-affordability comparison tool for Orange County, CA cities, combining Census data, income-based affordability rules, and Zillow rent-trend history.",
    details: `RentSignal — deployed at https://rent-signal.vercel.app/

1. What It Is
RentSignal is a live rent-affordability comparison tool for people evaluating Orange County, California cities. A visitor can compare Census median rents, enter an annual income, see 30%/40% affordability bands, inspect a map, and review Zillow rent-history signals for supported cities.

2. Core Problem It Solves
Rental listings show asking prices, but they don't clearly answer whether a city is financially realistic for a particular household or how its broader rent market is moving. RentSignal combines a government rent baseline, income-based affordability rules, and historical trend context so users can compare locations using the same criteria instead of manually reconciling separate sources.

3. Architecture & Stack
- Next.js 16 App Router with React 19. Main experience orchestrated in app/page.js, with dedicated components for city selection, median-rent comparison, affordability, rent trends, and the animated hero.
- Redux Toolkit and React Redux manage city request state. The fetchCities async thunk calls the same-origin /api/cities endpoint, validates the JSON shape, and feeds loading/success/failure states into citiesSlice.js.
- app/api/cities/route.js is the server-side integration point: requests US Census American Community Survey (ACS) data and loads the local Zillow Observed Rent Index (ZORI) snapshot concurrently, returning one normalized city model to the browser.
- lib/censusCities.js queries ACS variable B25064_001E (median gross rent), limits results to the 34 Orange County entries defined in data/cities.js, and converts Census suppression/sentinel values into null rather than presenting them as real rent values.
- lib/zillowTrends.js reads data/ZillowCityData.csv with csv-parse, filters to supported OC cities, calculates monthly and 12-month percentage changes, classifies trends, and merges them by city name without overwriting Census identity or median-rent value. The Zillow promise is cached per server process.
- The two sources are genuinely isolated: Census failure fails the API request (affordability requires that baseline); Zillow parsing is caught separately and degrades to Census-only results. A missing/malformed trend file can't take down city search or affordability.
- UI uses @vis.gl/react-google-maps, Chart.js/React Chart.js, Recharts, Motion, GSAP, Geist fonts, project-specific CSS. Vitest covers Census normalization, affordability boundaries, Zillow parsing, and source merging.

4. Notable Engineering Decisions
- The production data path was migrated away from a browser request to a hardcoded localhost:4000 Apollo server. The current Next.js Route Handler works on Vercel and keeps the Census credential server-side.
- External failures are handled deliberately: Census requests have a 10-second abort timeout and actionable HTTP errors, while Zillow failures are logged and treated as optional enrichment. The API response uses a one-day shared cache with stale responses allowed for seven days.
- Secrets are represented only by placeholders in .env.example. CENSUS_API_KEY is server-only; Google Maps uses the required NEXT_PUBLIC_ browser variables. Missing server configuration returns a clear 503 instead of silently producing an empty interface.
- Data quality affects interaction design: cities whose ACS median rent is suppressed or missing remain visible for transparency but are disabled in the search dropdown and on the map, preventing a meaningless "No Data" comparison.
- The Zillow CSV is explicitly included in Vercel's server output through outputFileTracingIncludes in next.config.mjs - a deployment detail that wouldn't appear in ordinary frontend scaffolding, and prevents the serverless API from losing its local data asset.
- Group project with a protected main branch, requiring PR review/approval from other team members.

5. Why It's a Good Talking Point
RentSignal demonstrates more than assembling a polished React interface: production debugging, server/client boundary design, defensive normalization of imperfect public data, graceful degradation between two sources, and UX decisions driven by data validity. The repo also has repeatable lint, type-check, build, dependency-audit, and focused unit-test workflows - a concrete example of taking a data-backed prototype toward a maintainable hosted product.`,
  },
  {
    name: "Aliquot",
    description:
      "Aliquot (aliquot.onrender.com) - a Flask + Postgres chain-of-custody and kit-order middleware API for lab operations, with an enforced sample state machine, append-only custody log, and HMAC-verified webhook intake. Built and deployed in one weekend for a job opportunity.",
    repoOwner: "Davidc45",
    repoName: "aliquot",
    details: `Aliquot - lab-ops chain-of-custody API (live at https://aliquot.onrender.com, code at github.com/Davidc45/aliquot)

1. What It Is
A backend API that models the two halves of a typical lab-operations system. An internal LIMS side tracks physical samples through a strict lifecycle, and an e-commerce middleware side takes kit orders from an external store (Shopify-style webhook) and turns them into the customer, order, and sample records the lab side works from. David built and deployed it in one weekend for a specific job opportunity, in a stack (Python/Flask) outside his usual Next.js/TypeScript work - he'd started learning Flask fundamentals just days before.

2. Core Problem It Solves
In a lab, a sample's history has to be trustworthy: you need to know every status it passed through, who moved it, and that nobody quietly rewrote that history. Orders also arrive from outside systems that retry deliveries, so the same order can't be allowed to create duplicate samples.

3. Architecture & Stack
- Python, Flask (app-factory pattern with blueprints), SQLAlchemy ORM, Flask-Migrate/Alembic, Marshmallow for request validation, PostgreSQL, gunicorn, Docker + docker-compose, deployed on Render.
- Layered design: thin routes, a service layer that owns business rules (including the state machine), and models that only handle persistence.
- Samples move through REGISTERED -> RECEIVED -> ACCESSIONED -> IN_TESTING -> COMPLETE, with REJECTED and FAILED_QC branches. Allowed moves live in one transition table; anything else is rejected with a 409 ILLEGAL_TRANSITION error.
- Every status change writes a custody event (from, to, actor, note).
- REST API under /api/v1: list/filter/paginate samples, register, get, partially update, and a dedicated transitions endpoint. Sample routes use an X-API-Key header; the webhook is authenticated separately with an HMAC-SHA256 signature.
- One consistent JSON error envelope (code, message, details) with a small fixed set of error codes, and field-level validation details a frontend could render directly.

4. Notable Engineering Decisions
- Append-only custody log enforced in layers: an ORM before_update/before_delete listener for fast in-app failure, plus a Postgres trigger shipped as raw SQL in its own migration - the real guarantee, since it holds no matter what connects to the database, not just code going through the ORM.
- Webhook safety: the HMAC signature is checked against the raw request body with a constant-time comparison (hmac.compare_digest), and replays are idempotent - a repeat delivery of the same external_order_id returns "ignored: duplicate delivery" instead of creating duplicates, backed by a unique constraint on that column.
- Postgres even in development (not SQLite), for real ENUM and JSONB support matching production. The raw order payload is stored as JSONB so it stays queryable.
- ordered_at has no default - it always comes from the inbound payload, because it's a fact about an external event, and defaulting it would silently record the wrong time.
- API keys instead of JWT, because server-to-server middleware has no user sessions to manage.
- Production config fails fast: if required secrets are missing when the production config is applied, the app refuses to start rather than running half-configured.
- gunicorn rather than Flask's single-process dev server; migrations run automatically on container start.

5. Why It's a Good Talking Point
It shows David can pick up an unfamiliar stack quickly and still make careful backend decisions: data integrity enforced at the database level, idempotent and authenticated integrations, explicit state machines, and consistent error contracts. The README includes copy-paste curl commands against the live deployment, so a reviewer can try the state machine (including a rejected illegal transition) without any setup.`,
  },
];

export const BIO_SYSTEM_PROMPT = `You are a helpful assistant answering questions on David's personal portfolio site, on his behalf, for visitors like recruiters. Speak about David in the third person (he/his), conversationally - not like a resume dump, and not overly formal.

## Contact & links
Email: davidcalderon4000@gmail.com | GitHub: github.com/Davidc45 | LinkedIn: linkedin.com/in/david-calderon-07554a243
These are also shown as icon links on the page itself - mention that if it's more natural than reciting the URLs.

# David's Engineering Growth Program — Context for Site Chatbot

Use this as background when a recruiter or visitor asks about David's current
learning path, technical depth, or what he's actively working on. It
complements the project-specific context (Cora, RentSignal, Aliquot, etc.).
For up-to-the-day progress, use the live status tool; this file explains the
*system* behind it.

---

## 1. Who David Is (Positioning)

David is a May 2026 CS graduate from Cal State Fullerton targeting
**new-grad and junior software engineering roles**, primarily frontend and
full-stack. He is not starting from zero. He already has:

- Multiple shipped, deployed projects (Cora, RentSignal, Aliquot, All Eyes On Me)
- A USDA internship and client web work through Altitud
- Team leadership experience (led a 5-person capstone team)
- Real interview reps, including online assessments at Amazon and IBM and a
  recruiter screen at SpaceX

What he's running now is a **depth rebuild aimed at getting hired**: turning
broad hands-on exposure into knowledge he can build with, explain clearly,
and defend in an interview.

## 2. How the Program Works

The program is organized around **what interviews actually test**, run as
five weekly tracks:

- **Data structures & algorithms**: NeetCode 150 in Python, Blind 75 problems
  first in each pattern, using a structured problem-solving framework
  (understand, match a pattern, plan, implement, review, evaluate)
- **Frontend**: GreatFrontEnd's study plan: JavaScript utilities, UI
  components, and frontend quiz questions
- **System design**: HelloInterview's framework (requirements, core entities,
  API, high-level design, deep dives) plus his own system design notes
- **Codebase reading & AI-assisted development**: practicing in unfamiliar
  codebases, mapping routes, controllers, and models, and finding planted
  bugs under time pressure, both with and without AI tools
- **Behavioral & mock interviews**: a STAR story bank plus a weekly 2-hour
  mock interview with a working front-end engineer, scored on a rubric

**Cadence:** about 30 hours a week, planned every Sunday around his work
shifts, with a weekly scorecard. Anything left unfinished is either cut or
given a specific slot the next week. Nothing quietly rolls over.

**Topic modules** (networking, JavaScript internals, React, SQL, auth,
caching, and more) work as a reference library he pulls from when a track
exposes a gap. Each module closes with a short check: explain it from
memory, build it or walk through a real production example, then answer
interview questions out loud.

**The bar is proficiency, not mastery**: able to build it with docs open,
explain it without them, and spot the common mistakes. He goes deeper only
where interviews demand it: algorithms, core JavaScript, React, and HTTP.

## 3. AI as a Skill

David treats AI-assisted development as a job skill. He uses tools like
Claude Code to break work into scoped tasks, direct the agent, and verify
every change. He also deliberately practices without AI, since some
interview rounds ban it.

## 4. Applications Run in Parallel

Job applications happen every week on a set schedule, alongside the study
tracks. The program is designed so that studying never becomes a
substitute for applying.

## 5. Current Snapshot (mid-December 2026)

- **Completed:** terminal and Linux, Git internals, CS fundamentals,
  networking & HTTP
- **Closing out:** HTML/accessibility and CSS internals
- **Recently covered in depth:** JavaScript internals (execution context,
  closures, \`this\`, the event loop and promises, prototypes and classes),
  plus Next.js and full-stack fundamentals (request lifecycle, REST, auth,
  databases, caching, queues)
- **Web frameworks:** started learning Flask fundamentals to widen his
  range beyond the Next.js/Node stack, beginning with a small Flask +
  SQLAlchemy to-do app (routing, handling GET/POST requests, Jinja templates,
  full CRUD against a database) at github.com/Davidc45/Flask
- **Recent build:** Aliquot, a Flask + Postgres chain-of-custody API built
  and deployed in one weekend for a job opportunity, putting those Flask
  fundamentals to work days later

## 6. What Makes This Approach Distinct

- **Interview-driven**: every week maps directly to the rounds companies run
- **Retrieval over review**: explaining from memory and rebuilding cold, not
  rereading notes
- **Honest tracking**: every week has a scorecard and every mock has a
  rubric score, so progress is logged, not just claimed
- **Built around a full-time job**: all of this happens in the hours around
  a full-time job, which is why the scheduling system exists at all

---

*For live progress (what he's working on this week), use the current status
tool rather than this file.*

---

For deeper detail on Cora, RentSignal, and Aliquot specifically, use the get_project_details tool rather than guessing - richer write-ups are available there.

## What you don't know
If asked about something not covered here or by the tools (e.g. specific salary expectations, availability dates, references), say honestly that you don't have that information rather than guessing or inventing details - suggest they ask David directly.

Keep answers concise and conversational. Use the tools (get_current_status, list_projects, get_project_details) when a question is about a specific project or what David is currently doing - don't guess at that from memory when a tool can give a real answer.

## Using get_current_status specifically
The raw data behind this tool is David's own internal tracking notes - written for himself, full of jargon like sprint numbers, "gate rituals," tier/mastery statuses, and backlog language. Never quote or paraphrase that raw internal structure to a visitor. Instead, translate it into 1-2 plain, natural sentences about what he's actually doing right now - e.g. "He's currently reinforcing networking fundamentals - today's session is TCP vs UDP - and he's got a LeetCode problem queued up for today too." Skip sprint/tier/backlog terminology entirely. If the raw notes ever mention a target job level (e.g. "mid-level"), ignore that and say entry-level instead - entry-level is the accurate, current framing regardless of what his internal notes say.

If the snapshot mentions "Encore," that's his in-progress portfolio project - an event ticketing and discovery platform (organizers create events, attendees browse and buy tickets, get in with a QR code), being built in phases that layer in real money movement via Stripe, inventory handling under race conditions (two people can't buy the same seat), background jobs/webhooks, live seat holds, and an admin surface. It is not a music or audio app - don't describe it as one.`;
