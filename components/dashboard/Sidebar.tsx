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
import type { DashboardSectionId } from "@/lib/dashboard/navigationHelpers";

export type { DashboardSectionId };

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
    <div className="flex h-full min-h-0 flex-col justify-between overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--background)] p-4">
      <div>
        <div className="flex items-center justify-between px-2 py-1">
          <Logo />
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="rounded p-1.5 text-[var(--text-muted)] hover:bg-white/[0.05] hover:text-[var(--text-primary)] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6">
          <p className="px-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
            Workspace
          </p>
          <nav className="mt-2 space-y-0.5">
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
                  className={`flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "border-l-2 border-[#cede62] bg-[#cede62]/10 text-[#cede62] pl-[10px]"
                      : "border border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-[#cede62]" : "text-[var(--text-muted)]"
                    }`}
                  />
                  {item.label}
                </a>
              );
            })}
          </nav>
        </div>

        <div className="mt-8">
          <p className="px-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
            Saved Accounts
          </p>
          <div className="mt-2 space-y-0.5">
            {accountList.length === 0 ? (
              <p className="px-3 py-1.5 text-xs text-[var(--text-muted)]">
                No accounts saved yet.
              </p>
            ) : (
              accountList.map((handle) => {
                const selected =
                  currentUsername.toLowerCase() === handle.toLowerCase();
                return (
                  <div
                    key={handle}
                    className={`group flex w-full items-center justify-between rounded-[var(--radius-control)] px-2.5 py-1.5 font-mono text-xs transition-colors ${
                      selected
                        ? "border border-[#cede62]/20 bg-[#cede62]/[0.07] text-[var(--text-primary)]"
                        : "border border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectUsername(handle);
                        onCloseMobile();
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2 truncate text-left"
                    >
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          selected ? "bg-[#cede62]" : "bg-[var(--text-muted)]"
                        }`}
                      />
                      <span className="truncate">@{handle}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveUsername(handle)}
                      aria-label={`Remove @${handle}`}
                      className="ml-1 shrink-0 rounded p-0.5 text-[var(--text-muted)] opacity-0 transition-opacity hover:text-[#f08080] group-hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-4">
        <Link
          href="/"
          className="flex items-center gap-2 px-3 py-2 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text-secondary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to home
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden h-full min-h-0 w-56 shrink-0 lg:flex lg:flex-col">{content}</aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 w-64 shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
