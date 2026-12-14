const EXPERIENCE = [
  {
    role: "Co-Founder / Front-End Developer",
    company: "Altitud",
    dates: "Sep 2024 — Feb 2026",
    highlight:
      "Delivered 6+ production client sites; cut feature delivery time ~25% with a shared React + Tailwind component system.",
  },
  {
    role: "Software Developer",
    company: "US Department of Agriculture",
    dates: "Jun 2024 — Aug 2024",
    highlight:
      "Cut researcher query time ~40% across 30K+ crop fields with filterable, column-level data views.",
  },
  {
    role: "Full-Stack Engineer, Team Lead",
    company: "Cora",
    dates: "Sep 2025 — May 2026",
    highlight:
      "Led a 5-person team; cut incident update latency from ~10-15s to <1s with realtime Supabase sync.",
  },
  {
    role: "Web Developer",
    company: "GPP",
    dates: "Apr 2024 — Sep 2024",
    highlight:
      "Shipped a Next.js + TypeScript learning platform for 2,000+ students; cut UI build time to ~5-6 hrs/page.",
  },
];

export default function ExperienceSection() {
  return (
    <div className="border border-line bg-panel">
      <div className="flex items-center justify-between border-b border-line px-4 py-2">
        <h2 className="text-[11px] uppercase tracking-[0.2em] text-muted">Experience</h2>
        <span className="font-mono text-[11px] text-muted">log · {EXPERIENCE.length}</span>
      </div>
      <div className="divide-y divide-line">
        {EXPERIENCE.map((e) => (
          <div
            key={e.company}
            className="group relative px-4 py-3.5 transition-colors hover:bg-panel-2 sm:px-5"
          >
            {/* accent tick that lights up on hover */}
            <span className="absolute left-0 top-0 h-full w-px bg-transparent transition-colors group-hover:bg-accent" />
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <p className="text-sm text-foreground">
                <span className="font-semibold">{e.role}</span>
                <span className="text-accent"> · {e.company}</span>
              </p>
              <p className="whitespace-nowrap font-mono text-[11px] tabular-nums text-muted">
                {e.dates}
              </p>
            </div>
            <p className="mt-1.5 font-sans text-[13px] leading-relaxed text-muted">
              {e.highlight}
            </p>
          </div>
        ))}
      </div>
      <p className="border-t border-line px-4 py-2 font-sans text-[11px] text-muted sm:px-5">
        Ask the assistant above for the full breakdown of any role.
      </p>
    </div>
  );
}
