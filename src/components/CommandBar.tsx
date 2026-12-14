"use client";

import SessionTimer from "@/components/SessionTimer";
import SocialLinks from "@/components/SocialLinks";

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

const NAV = [
  { label: "Ask", target: "ask" },
  { label: "Toolkit", target: "toolkit" },
  { label: "Experience", target: "experience" },
  { label: "Projects", target: "projects" },
];

export default function CommandBar() {
  return (
    <header
      id="site-header"
      className="sticky top-0 z-50 border-b border-line bg-background/85 backdrop-blur-md"
    >
      <div className="mx-auto flex h-14 w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left cluster — wordmark + embedded hardware readout */}
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          {/* Wordmark is hidden on mobile to free room for the LIVE readout + socials */}
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="hidden shrink-0 cursor-pointer font-display text-[11px] font-bold tracking-[0.18em] text-foreground transition-colors hover:text-accent sm:inline-block sm:text-sm"
          >
            ALL&nbsp;EYES&nbsp;ON&nbsp;ME
          </button>

          <span className="hidden h-5 w-px bg-line sm:block" />

          <button
            onClick={() => scrollToId("feed")}
            aria-label="Jump to live feed"
            className="flex cursor-pointer items-center gap-2 border border-line bg-panel px-2 py-1 text-[11px] leading-none transition-colors hover:border-line-bright sm:text-xs"
          >
            <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-accent" />
            <span className="font-medium tracking-wide text-accent">LIVE</span>
            <SessionTimer />
          </button>
        </div>

        {/* Right cluster — nav + social */}
        <div className="flex items-center gap-3 sm:gap-5">
          <nav className="hidden items-center gap-4 text-xs text-muted md:flex lg:gap-5">
            {NAV.map((l) => (
              <button
                key={l.target}
                onClick={() => scrollToId(l.target)}
                className="cursor-pointer whitespace-nowrap transition-colors hover:text-accent"
              >
                {l.label}
              </button>
            ))}
          </nav>

          <span className="hidden h-5 w-px bg-line md:block" />

          <SocialLinks />
        </div>
      </div>
    </header>
  );
}
