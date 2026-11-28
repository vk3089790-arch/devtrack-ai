"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Compass,
  Cpu,
  FolderGit2,
  GraduationCap,
  LayoutDashboard,
  Lightbulb,
  PieChart,
  Repeat,
  X,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";

export type DashboardSectionId =
  | "overview"
  | "repositories"
  | "languages"
  | "recommendations"
  | "recurring-issues"
  | "growth-intelligence"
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
  { id: "recommendations", label: "Next Steps", icon: Lightbulb },
  { id: "recurring-issues", label: "Recurring Issues", icon: Repeat },
  { id: "growth-intelligence", label: "Growth Intelligence", icon: GraduationCap },
  { id: "code-review", label: "AI Code Review", icon: Cpu },
  { id: "roadmap", label: "Growth Roadmap", icon: Compass },
];

interface SidebarProps {
  activeSection: DashboardSectionId;
  onSelectSection: (section: DashboardSectionId) => void;
  currentUsername: string;
  recentUsernames: string[];
  onSelectUsername: (username: string) => void;
  onRemoveUsername: (username: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  currentUsername,
  recentUsernames,
  onSelectUsername,
  onRemoveUsername,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const accountList = recentUsernames.slice(0, 6);

  const content = (
    <div className="flex h-full flex-col justify-between bg-[#080b13] p-4">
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
            Workspace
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
                      ? "border border-indigo-500/30 bg-indigo-500/15 text-indigo-100 shadow-sm shadow-indigo-500/10"
                      : "border border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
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
            Saved Accounts
          </p>
          <div className="mt-2 space-y-1">
            {accountList.length === 0 ? (
              <p className="px-3 py-1.5 text-xs text-zinc-500">
                No accounts saved yet.
              </p>
            ) : (
              accountList.map((handle) => {
                const selected =
                  currentUsername.toLowerCase() === handle.toLowerCase();
                return (
                  <div
                    key={handle}
                    className={`group flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 font-mono text-xs transition ${
                      selected
                        ? "border border-white/10 bg-white/[0.08] text-zinc-100"
                        : "border border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectUsername(handle);
                        onCloseMobile();
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      {selected && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                      )}
                      <span className="truncate">@{handle}</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveUsername(handle);
                      }}
                      aria-label={`Remove @${handle} from saved accounts`}
                      title={`Remove @${handle}`}
                      className="ml-1.5 shrink-0 cursor-pointer rounded p-1 text-zinc-400 transition hover:bg-white/[0.1] hover:text-rose-300"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <div className="space-y-3 border-t border-white/[0.06] pt-4">
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-zinc-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            GitHub &amp; Gemini Live
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
            Account data, repo reviews, recommendations, and roadmaps are saved
            per profile.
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
      <aside className="hidden w-64 shrink-0 border-r border-white/[0.08] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{content}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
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
