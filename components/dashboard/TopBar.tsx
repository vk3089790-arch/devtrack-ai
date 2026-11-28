"use client";

import { Menu } from "lucide-react";
import { UsernameSearch } from "@/components/shared/UsernameSearch";
import type { DashboardViewState } from "@/types/devtrack";

interface TopBarProps {
  username: string;
  onSearch: (username: string) => void;
  onOpenMobileMenu: () => void;
  viewState: DashboardViewState;
  onChangeViewState: (state: DashboardViewState) => void;
}

const STATE_OPTIONS: { value: DashboardViewState; label: string }[] = [
  { value: "ready", label: "Ready" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "error", label: "Error" },
];

export function TopBar({
  username,
  onSearch,
  onOpenMobileMenu,
  viewState,
  onChangeViewState,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#07090f]/85 backdrop-blur-md">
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
              placeholder="Search GitHub username (e.g. shadcn, gaearon)..."
              onSearch={onSearch}
            />
          </div>
        </div>

        {/* Demo state switcher so loading/empty/error states are easy to inspect */}
        <div className="flex items-center gap-2">
          <span className="hidden font-mono text-[11px] text-zinc-500 sm:inline">
            State:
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
      </div>
    </header>
  );
}
