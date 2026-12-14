const TECHNOLOGIES = [
  { name: "TypeScript", glyph: "TS" },
  { name: "JavaScript", glyph: "JS" },
  { name: "React", glyph: "JSX" },
  { name: "Next.js", glyph: "N" },
  { name: "Node.js", glyph: "ND" },
  { name: "Express", glyph: "EX" },
  { name: "Tailwind CSS", glyph: "TW" },
  { name: "shadcn/ui", glyph: "UI" },
  { name: "Supabase", glyph: "SB" },
  { name: "SQL", glyph: "SQL" },
  { name: "HTML", glyph: "<>" },
  { name: "CSS", glyph: "{}" },
  { name: "Git/GitHub", glyph: "GIT" },
  { name: "Vercel", glyph: "VC" },
  { name: "Figma", glyph: "FIG" },
];

// Named to match the historical import; now a static, high-density grid that
// reads like a dependency manifest rather than a marquee.
export default function TechCarousel() {
  return (
    <section className="w-full border border-line bg-panel">
      <div className="flex items-center justify-between border-b border-line px-4 py-2">
        <h2 className="text-[11px] uppercase tracking-[0.2em] text-muted">Toolkit</h2>
        <span className="font-mono text-[11px] text-muted">
          dependencies · {TECHNOLOGIES.length}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {TECHNOLOGIES.map((tech) => (
          <div
            key={tech.name}
            className="group flex items-center gap-2.5 bg-panel px-3 py-2.5 transition-colors hover:bg-panel-2"
          >
            <span className="flex h-5 min-w-[1.75rem] items-center justify-center border border-line px-1 font-display text-[9px] font-bold text-foreground transition-colors group-hover:border-accent group-hover:text-accent">
              {tech.glyph}
            </span>
            <span className="truncate font-mono text-xs text-muted transition-colors group-hover:text-foreground">
              {tech.name}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
