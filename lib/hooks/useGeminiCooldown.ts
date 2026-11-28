"use client";

import { useEffect, useState } from "react";
import { GEMINI_MODEL } from "@/lib/gemini/config";
import {
  clearGeminiCooldown,
  GEMINI_COOLDOWN_EVENT,
  getGeminiCooldown,
  setGeminiCooldown,
} from "@/lib/storage/devtrackStorage";
import type { GeminiCooldownState } from "@/types/devtrack";

export function useGeminiCooldown() {
  const [cooldown, setCooldown] = useState<GeminiCooldownState | null>(() =>
    getGeminiCooldown()
  );

  useEffect(() => {
    const sync = () => {
      setCooldown(getGeminiCooldown());
    };

    window.addEventListener(GEMINI_COOLDOWN_EVENT, sync);
    window.addEventListener("storage", sync);

    let expireTimer: ReturnType<typeof setTimeout> | undefined;
    if (cooldown?.retryAt) {
      const remainingMs = new Date(cooldown.retryAt).getTime() - Date.now();
      if (remainingMs > 0) {
        expireTimer = setTimeout(sync, remainingMs + 50);
      }
    }

    return () => {
      window.removeEventListener(GEMINI_COOLDOWN_EVENT, sync);
      window.removeEventListener("storage", sync);
      if (expireTimer) clearTimeout(expireTimer);
    };
  }, [cooldown?.retryAt]);

  const recordQuotaError = (payload: {
    model?: string;
    error?: string;
    code?: string;
    retryAt?: string | null;
  }) => {
    setGeminiCooldown({
      model: payload.model ?? GEMINI_MODEL,
      message:
        payload.error ??
        "Gemini Free Tier quota exhausted. Wait for quota reset before retrying.",
      code: payload.code ?? "GEMINI_QUOTA_EXCEEDED",
      retryAt: payload.retryAt ?? null,
      recordedAt: new Date().toISOString(),
    });
  };

  const resetCooldown = () => {
    clearGeminiCooldown();
  };

  return {
    cooldown,
    isCooldownActive: Boolean(cooldown),
    recordQuotaError,
    resetCooldown,
  };
}
