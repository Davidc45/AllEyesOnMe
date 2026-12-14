import Player from "@/components/Player";
import NowPlaying from "@/components/NowPlaying";
import ChatWidget from "@/components/ChatWidget";
import SocialLinks from "@/components/SocialLinks";
import NotifyButton from "@/components/NotifyButton";
import CommentBox from "@/components/CommentBox";
import StatsPanel from "@/components/StatsPanel";
import TechCarousel from "@/components/TechCarousel";
import ExperienceSection from "@/components/ExperienceSection";
import ProjectsSection from "@/components/ProjectsSection";
import CommandBar from "@/components/CommandBar";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <CommandBar />

      {/* mission line — tagline + notify, as a status strip under the bar */}
      <div className="border-b border-line">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col items-start justify-between gap-2 px-4 py-3 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p className="font-sans text-[13px] leading-relaxed text-muted">
            Live from my desk while I prep for entry-level SWE roles — ask the bot anything about
            me, my projects, or what I&rsquo;m working on right now.
          </p>
          <div className="shrink-0">
            <NotifyButton />
          </div>
        </div>
      </div>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        {/* ── HERO: watch-and-chat split screen ───────────────────────── */}
        <section
          id="feed"
          className="rise-in grid scroll-mt-20 grid-cols-1 border border-line lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
        >
          {/* Left — live feed + docked audio status line */}
          <div className="flex flex-col border-b border-line lg:border-b-0 lg:border-r">
            <Player />
            <NowPlaying />
          </div>

          {/* Right — the interactive core */}
          <div id="ask" className="flex scroll-mt-20 flex-col">
            <div className="min-h-0 flex-1">
              <ChatWidget />
            </div>
            <CommentBox />
          </div>
        </section>

        {/* ── METRICS ─────────────────────────────────────────────────── */}
        <section className="mt-5 sm:mt-6">
          <StatsPanel />
        </section>

        {/* ── TOOLKIT ──────────────────────────────────────────────────── */}
        <section id="toolkit" className="mt-5 scroll-mt-20 sm:mt-6">
          <TechCarousel />
        </section>

        {/* ── EXPERIENCE ───────────────────────────────────────────────── */}
        <section id="experience" className="mt-5 scroll-mt-20 sm:mt-6">
          <ExperienceSection />
        </section>

        {/* ── PROJECTS ─────────────────────────────────────────────────── */}
        <section id="projects" className="mt-5 scroll-mt-20 sm:mt-6">
          <ProjectsSection />
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-3 px-4 py-5 sm:flex-row sm:px-6 lg:px-8">
          <span className="font-mono text-[11px] text-muted">
            © 2026 David Calderon · alleyesonme.cc
          </span>
          <SocialLinks />
        </div>
      </footer>
    </div>
  );
}
