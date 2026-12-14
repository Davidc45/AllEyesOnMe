import Image from "next/image";

type ProjectEntry = {
  status: "ACTIVE" | "ARCHIVED";
  // "api" = backend-only service with no UI: renders a terminal panel in
  // place of a screenshot and links to the repo, so nobody clicks through
  // expecting a website.
  kind?: "web" | "api";
  title: string;
  description: string;
  note?: string;
  tech: string[];
  href: string;
  domain: string;
  image?: string;
};

const ALIQUOT_FLOW = ["REGISTERED", "RECEIVED", "ACCESSIONED", "IN_TESTING", "COMPLETE"];

// Static illustration of what Aliquot does: the sample state machine and the
// API rejecting an illegal jump. Deliberately not a live call - the demo
// depends on a free-tier host that sleeps.
function AliquotPanel() {
  return (
    <div className="absolute inset-0 flex flex-col justify-center gap-2.5 px-4 pt-7 font-mono text-[10px] leading-none">
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1.5">
        {ALIQUOT_FLOW.map((s, idx) => (
          <span key={s} className="flex items-center gap-1">
            {idx > 0 && <span className="text-line-bright">→</span>}
            <span className="border border-line-bright px-1 py-0.5 text-foreground/80">{s}</span>
          </span>
        ))}
      </div>
      <div className="text-muted">
        <span className="text-line-bright">↳ </span>REJECTED · FAILED_QC
      </div>
      <div className="mt-1 border-t border-line pt-2.5 text-muted">
        <span className="text-line-bright">$ </span>POST /samples/ACC-001/transitions
        <span className="text-foreground/70"> {"{"}&quot;to_status&quot;:&quot;COMPLETE&quot;{"}"}</span>
      </div>
      <div className="text-accent/70 transition-colors group-hover:text-accent">
        ← 409 ILLEGAL_TRANSITION
      </div>
    </div>
  );
}

const PROJECTS: ProjectEntry[] = [
  {
    status: "ACTIVE",
    title: "Cora",
    description:
      "Geospatial PWA for hyper-local incident awareness — a synced map + feed, built and led with a 5-person team.",
    note: "Presented at the CSUF ECS Student Innovation Expo, 2026",
    tech: ["Next.js", "TypeScript", "Supabase", "PostGIS", "Tailwind"],
    href: "https://cora.fyi",
    domain: "cora.fyi",
    image: "/cora.jpeg",
  },
  {
    status: "ACTIVE",
    title: "RentSignal",
    description:
      "Rent-affordability comparison tool for Orange County cities — Census data, income rules, and Zillow rent-trend history.",
    tech: ["Next.js", "Redux Toolkit", "Chart.js", "Google Maps API"],
    href: "https://rent-signal.vercel.app/",
    domain: "rent-signal.vercel.app",
    image: "/rent-signal.png",
  },
  {
    status: "ACTIVE",
    kind: "api",
    title: "Aliquot",
    description:
      "Chain-of-custody API for lab operations — an enforced sample state machine, an append-only audit log, and signed, replay-safe webhook intake.",
    note: "Backend service · no UI · built and deployed in one weekend",
    tech: ["Flask", "PostgreSQL", "SQLAlchemy", "Docker"],
    href: "https://github.com/Davidc45/aliquot",
    domain: "github.com/Davidc45/aliquot",
  },
  {
    status: "ACTIVE",
    title: "Calderon Bulldogs",
    description:
      "Full-stack e-commerce platform for a local dog breeding business — CMS, PayPal checkout, booking.",
    tech: ["Next.js", "React", "TypeScript", "PostgreSQL", "Prisma"],
    href: "https://calderonbulldogs.com",
    domain: "calderonbulldogs.com",
    image: "/calderon.jpg",
  },
  {
    status: "ACTIVE",
    title: "GPP",
    description:
      "Educational platform giving high-school students access to business content, built for 2,000+ users.",
    tech: ["Next.js", "React", "TypeScript", "SQL"],
    href: "https://green-portfolio-website.vercel.app/",
    domain: "green-portfolio-website.vercel.app",
    image: "/green.png",
  },
  {
    status: "ACTIVE",
    title: "Altitud",
    description:
      "Full-stack landing page built to convert visitor traffic into client leads for Altitud.",
    tech: ["Next.js", "React", "TypeScript"],
    href: "https://altitud.tech",
    domain: "altitud.tech",
    image: "/altitud.svg",
  },
];

export default function ProjectsSection() {
  return (
    <div className="w-full">
      <div className="mb-3 flex items-center justify-between border-b border-line px-1 pb-2">
        <h2 className="text-[11px] uppercase tracking-[0.2em] text-muted">Projects</h2>
        <span className="font-mono text-[11px] text-muted">
          {PROJECTS.length} shipped · all active
        </span>
      </div>
      <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
        {PROJECTS.map((p, i) => (
          <a
            key={p.title}
            href={p.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col bg-panel transition-colors hover:bg-panel-2"
          >
            {(p.image || p.kind === "api") && (
              <div className="relative h-40 w-full overflow-hidden border-b border-line bg-black/40 sm:h-48">
                {p.kind === "api" ? (
                  <AliquotPanel />
                ) : (
                  p.image && (
                    <Image
                      src={p.image}
                      alt={`${p.title} screenshot`}
                      fill
                      unoptimized={p.image.endsWith(".svg")}
                      className={`object-contain grayscale transition-all duration-500 group-hover:grayscale-0 ${
                        p.image.endsWith(".svg") ? "p-8" : ""
                      }`}
                    />
                  )
                )}
                {/* bordered status badge, embedded top-left over the frame */}
                {p.kind === "api" ? (
                  <span className="absolute left-2 top-2 flex items-center gap-1.5 border border-line-bright bg-background/70 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-foreground/80 backdrop-blur-sm">
                    <span className="h-1.5 w-1.5 bg-line-bright" />
                    API · No UI
                  </span>
                ) : (
                  <span
                    className={`absolute left-2 top-2 flex items-center gap-1.5 border px-1.5 py-0.5 text-[9px] uppercase tracking-wider backdrop-blur-sm ${
                      p.status === "ACTIVE"
                        ? "border-accent/50 bg-background/70 text-accent"
                        : "border-line bg-background/70 text-muted"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        p.status === "ACTIVE" ? "live-dot bg-accent" : "bg-line-bright"
                      }`}
                    />
                    {p.status}
                  </span>
                )}
              </div>
            )}
            <div className="flex flex-1 flex-col p-4">
              {/* asymmetrical header — index rail + title */}
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono text-[11px] text-muted">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="font-display text-sm font-bold text-foreground">{p.title}</h3>
              </div>
              <p className="mt-2 pl-[calc(0.625rem+1ch)] font-sans text-[13px] leading-relaxed text-muted">
                {p.description}
              </p>
              {p.note && (
                <p className="mt-1.5 pl-[calc(0.625rem+1ch)] font-mono text-[11px] text-accent">
                  {p.note}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-1 pl-[calc(0.625rem+1ch)]">
                {p.tech.map((t) => (
                  <span
                    key={t}
                    className="border border-line px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted"
                  >
                    {t}
                  </span>
                ))}
              </div>
              <p className="mt-4 pl-[calc(0.625rem+1ch)] font-mono text-xs text-accent transition-colors group-hover:text-foreground">
                {p.domain} →
              </p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
