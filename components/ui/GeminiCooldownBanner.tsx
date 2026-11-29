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
    <div className="flex flex-wrap items-start justify-between gap-3 rounded-[var(--radius-card)] border border-[#523a19] bg-[#523a19]/25 p-3.5 text-xs text-[#9e9f9f]">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#cede62]" />
        <div>
          <p className="font-semibold text-[#f4f4f4]">
            Gemini Free Tier Quota Exhausted
          </p>
          <p className="mt-0.5 text-[#9e9f9f]">
            {cooldown.message} {retryLabel}
          </p>
        </div>
      </div>

      {onClearCooldown && (
        <button
          type="button"
          onClick={onClearCooldown}
          className="inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-control)] border border-[#8a852b]/50 bg-[#523a19]/50 px-2.5 py-1 text-[11px] font-medium text-[#f4f4f4] transition-colors hover:bg-[#523a19]/75"
        >
          <RefreshCw className="h-3 w-3" />
          Retry Manually
        </button>
      )}
    </div>
  );
}
