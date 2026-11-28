"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import type { GeminiCooldownState } from "@/types/devtrack";

interface GeminiCooldownBannerProps {
  cooldown: GeminiCooldownState;
  onClearCooldown?: () => void;
}

export function GeminiCooldownBanner({
  cooldown,
  onClearCooldown,
}: GeminiCooldownBannerProps) {
  const retryLabel = cooldown.retryAt
    ? `Suggested retry after ${new Date(cooldown.retryAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}.`
    : "No fixed reset time was provided by Gemini.";

  return (
    <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <div>
          <p className="font-semibold text-amber-100">
            Gemini Free Tier Quota Exhausted
          </p>
          <p className="mt-0.5 text-amber-200/90">
            {cooldown.message} {retryLabel}
          </p>
        </div>
      </div>

      {onClearCooldown && (
        <button
          type="button"
          onClick={onClearCooldown}
          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-400/30 bg-amber-500/20 px-2.5 py-1 text-[11px] font-medium text-amber-100 hover:bg-amber-500/30"
        >
          <RefreshCw className="h-3 w-3" />
          Retry Manually
        </button>
      )}
    </div>
  );
}
