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
  onChangeViewState?: (state: DashboardViewState) => void;
}

const STATE_OPTIONS: { value: DashboardViewState; label: string }[] = [
  { value: "ready", label: "Ready" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "error", label: "Error" },
];

const STATE_BADGE_STYLES: Record<
  DashboardViewState,
  { dot: string; text: string; border: string; label: string }
> = {
  ready: {
    dot: "bg-emerald-400",
    text: "text-emerald-300",
    border: "border-emerald-500/25 bg-emerald-500/10",
    label: "Ready",
  },
  loading: {
    dot: "bg-indigo-400 animate-pulse",
    text: "text-indigo-300",
    border: "border-indigo-500/25 bg-indigo-500/10",
    label: "Loading",
  },
  empty: {
    dot: "bg-zinc-400",
    text: "text-zinc-300",
    border: "border-white/10 bg-white/[0.04]",
    label: "Empty",
  },
  error: {
    dot: "bg-rose-400",
    text: "text-rose-300",
    border: "border-rose-500/25 bg-rose-500/10",
    label: "Error",
  },
};

const IS_DEV = process.env.NODE_ENV === "development";

export function TopBar({
  username,
  onSearch,
  onRefresh,
  isRefreshing = false,
  onOpenMobileMenu,
  viewState,
  onChangeViewState,
}: TopBarProps) {
  const statusStyle = STATE_BADGE_STYLES[viewState];

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#06080e]/85 backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex flex-1 items-center gap-3 min-w-[220px]">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 lg:hidden"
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isRefreshing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">Refresh</span>
            </button>
          )}

          {/* Live read-only status indicator in production; dev preview switcher only in development */}
          {IS_DEV && onChangeViewState ? (
            <div className="flex items-center gap-2">
              <span className="hidden font-mono text-[11px] text-zinc-500 sm:inline">
                Dev State:
              </span>
              <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#0b0f17] p-0.5">
                {STATE_OPTIONS.map((opt) => {
                  const active = viewState === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeViewState(opt.value)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                        active
                          ? "bg-indigo-500/20 text-indigo-200"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium ${statusStyle.border} ${statusStyle.text}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
              {statusStyle.label}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
