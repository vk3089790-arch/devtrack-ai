"use client";

import Link from "next/link";
import {
  Compass,
  Cpu,
  FolderGit2,
  LayoutDashboard,
  PieChart,
  X,
  ArrowLeft,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { SAMPLE_USERNAMES } from "@/data/mock/developerData";

export type DashboardSectionId =
  | "overview"
  | "repositories"
  | "languages"
  | "code-review"
  | "roadmap";

const NAV_ITEMS: {
  id: DashboardSectionId;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "repositories", label: "Repositories", icon: FolderGit2 },
  { id: "languages", label: "Language Mix", icon: PieChart },
  { id: "code-review", label: "AI Code Review", icon: Cpu },
  { id: "roadmap", label: "Growth Roadmap", icon: Compass },
];

interface SidebarProps {
  activeSection: DashboardSectionId;
  onSelectSection: (section: DashboardSectionId) => void;
  currentUsername: string;
  onSelectUsername: (username: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  currentUsername,
  onSelectUsername,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const content = (
    <div className="flex h-full flex-col justify-between bg-[#090d16] p-4">
      <div>
        <div className="flex items-center justify-between px-2 py-1">
          <Logo />
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6">
          <p className="px-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
            Analytics
          </p>
          <nav className="mt-2 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => {
                    onSelectSection(item.id);
                    onCloseMobile();
                  }}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? "bg-indigo-500/15 text-indigo-200 border border-indigo-500/25"
                      : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100 border border-transparent"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? "text-indigo-400" : "text-zinc-500"
                    }`}
                  />
                  {item.label}
                </a>
              );
            })}
          </nav>
        </div>

        <div className="mt-8">
          <p className="px-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
            Sample Profiles
          </p>
          <div className="mt-2 space-y-1">
            {SAMPLE_USERNAMES.map((sample) => {
              const selected =
                currentUsername.toLowerCase() === sample.toLowerCase();
              return (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    onSelectUsername(sample);
                    onCloseMobile();
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left font-mono text-xs transition ${
                    selected
                      ? "bg-white/[0.08] text-zinc-100"
                      : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                  }`}
                >
                  <span>@{sample}</span>
                  {selected && (
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="space-y-3 border-t border-white/[0.06] pt-4">
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
          <p className="text-xs font-medium text-zinc-200">
            GitHub &amp; Gemini Live
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
            Profiles &amp; repos load live from GitHub. Code reviews and
            4-week roadmaps are powered by Gemini.
          </p>
        </div>
        <Link
          href="/"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-zinc-400 transition hover:bg-white/[0.04] hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Landing
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-white/[0.08] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{content}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-white/[0.08]">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
