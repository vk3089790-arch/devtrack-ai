"use client";

import { Loader2, Menu, RefreshCw } from "lucide-react";
import { UsernameSearch } from "@/components/shared/UsernameSearch";
import type { DashboardViewState } from "@/types/devtrack";

interface TopBarProps {
  username: string;
  onSearch: (username: string) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  onOpenMobileMenu: () => void;
  viewState: DashboardViewState;
}

const STATE_BADGE_STYLES: Record<
  DashboardViewState,
  { dot: string; text: string; border: string; label: string }
> = {
  ready: {
    dot: "bg-[#cede62]",
    text: "text-[#cede62]",
    border: "border-[#cede62]/25 bg-[#cede62]/10",
    label: "Ready",
  },
  loading: {
    dot: "bg-[#8a852b] animate-pulse",
    text: "text-[#c8a86b]",
    border: "border-[#8a852b]/30 bg-[#8a852b]/10",
    label: "Loading",
  },
  empty: {
    dot: "bg-[var(--text-muted)]",
    text: "text-[var(--text-secondary)]",
    border: "border-[var(--border-subtle)] bg-white/[0.04]",
    label: "Empty",
  },
  error: {
    dot: "bg-[#f08080]",
    text: "text-[#f08080]",
    border: "border-[#c44]/25 bg-[#c44]/10",
    label: "Error",
  },
};

export function TopBar({
  username,
  onSearch,
  onRefresh,
  isRefreshing = false,
  onOpenMobileMenu,
  viewState,
}: TopBarProps) {
  const statusStyle = STATE_BADGE_STYLES[viewState];

  return (
    <header className="shrink-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--background)]/95 backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex flex-1 items-center gap-3 min-w-[220px]">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="w-full max-w-md">
            <UsernameSearch
              key={username}
              initialValue={username}
              size="compact"
              placeholder="Enter GitHub username (e.g. vk3089790-arch)..."
              onSearch={onSearch}
            />
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {username && onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing || viewState === "loading"}
              aria-label="Refresh GitHub profile"
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isRefreshing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#cede62]" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">Refresh</span>
            </button>
          )}

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium ${statusStyle.border} ${statusStyle.text}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
            {statusStyle.label}
          </span>
        </div>
      </div>
    </header>
  );
}
