import { NextResponse } from "next/server";
import { GEMINI_MODEL } from "@/lib/gemini/config";

export interface GeminiErrorPayload {
  model?: string;
  error: string;
  code:
    | "GEMINI_QUOTA_EXCEEDED"
    | "GEMINI_RATE_LIMIT"
    | "AUTH_ERROR"
    | "INVALID_MODEL"
    | "UPSTREAM_ERROR";
  retryAfterSeconds?: number | null;
  retryAt?: string | null;
}

/**
 * Extracts retryDelay seconds from Gemini's error JSON/message if present.
 * Never assumes a fixed reset time if Gemini does not provide one.
 */
function extractRetryAfterSeconds(message: string): number | null {
  // Look for "retryDelay":"77821s" or retryDelay: "58s"
  const jsonMatch = message.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i);
  if (jsonMatch) {
    const secs = Math.ceil(Number(jsonMatch[1]));
    return Number.isFinite(secs) && secs > 0 ? secs : null;
  }

  // Look for "Please retry in 21h37m1.09s" or "Please retry in 45s"
  const textMatch = message.match(
    /retry in\s+(?:(\d+)h)?(?:(\d+)m)?(\d+(?:\.\d+)?)s/i
  );
  if (textMatch) {
    const hours = Number(textMatch[1] ?? 0);
    const mins = Number(textMatch[2] ?? 0);
    const secs = Number(textMatch[3] ?? 0);
    const total = Math.ceil(hours * 3600 + mins * 60 + secs);
    return Number.isFinite(total) && total > 0 ? total : null;
  }

  return null;
}

export function handleGeminiRouteError(
  routeName: string,
  err: unknown,
  fallbackMessage: string
): NextResponse<GeminiErrorPayload> {
  const errObj = err as { status?: number; name?: string; message?: string };
  const status = typeof errObj?.status === "number" ? errObj.status : undefined;
  const message = err instanceof Error ? err.message : fallbackMessage;
  const lower = message.toLowerCase();

  // Safe server-side logging: never logs API keys or user code
  console.error(`[${routeName}] Gemini request failed:`, {
    name: errObj?.name ?? "Error",
    status: status ?? "unknown",
    message: message.slice(0, 400),
  });

  if (
    status === 429 ||
    lower.includes("429") ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota") ||
    lower.includes("rate limit")
  ) {
    const isDailyOrFreeTierQuota =
      lower.includes("per day") ||
      lower.includes("free_tier") ||
      lower.includes("generaterequestsperday") ||
      lower.includes("resource_exhausted");

    const retryAfterSeconds = extractRetryAfterSeconds(message);
    const retryAt =
      retryAfterSeconds !== null
        ? new Date(Date.now() + retryAfterSeconds * 1000).toISOString()
        : null;

    return NextResponse.json(
      {
        model: GEMINI_MODEL,
        error: isDailyOrFreeTierQuota
          ? "Gemini Free Tier quota exhausted. Wait for your quota to reset before retrying."
          : "Gemini AI rate limit reached. Please wait briefly and retry.",
        code: isDailyOrFreeTierQuota
          ? "GEMINI_QUOTA_EXCEEDED"
          : "GEMINI_RATE_LIMIT",
        retryAfterSeconds,
        retryAt,
      },
      { status: 429 }
    );
  }

  if (
    status === 401 ||
    status === 403 ||
    lower.includes("api key") ||
    lower.includes("permission_denied") ||
    lower.includes("unauthenticated")
  ) {
    return NextResponse.json(
      {
        error:
          "Gemini API authentication failed. Verify GEMINI_API_KEY in .env.local.",
        code: "AUTH_ERROR",
      },
      { status: 401 }
    );
  }

  if (
    status === 404 ||
    (lower.includes("model") &&
      (lower.includes("not found") ||
        lower.includes("not supported") ||
        lower.includes("invalid")))
  ) {
    return NextResponse.json(
      {
        error:
          "Configured Gemini model is unavailable or unsupported for this request.",
        code: "INVALID_MODEL",
      },
      { status: 502 }
    );
  }

  return NextResponse.json(
    {
      error: fallbackMessage,
      code: "UPSTREAM_ERROR",
    },
    { status: 502 }
  );
}
