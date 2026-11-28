export const GITHUB_USERNAME_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;

export const GITHUB_REPO_REGEX = /^[a-zA-Z0-9._-]{1,100}$/;

export function isValidGithubUsername(value: string): boolean {
  return GITHUB_USERNAME_REGEX.test(value);
}

export function isValidGithubRepoName(value: string): boolean {
  return (
    GITHUB_REPO_REGEX.test(value) &&
    value !== "." &&
    value !== ".." &&
    !value.includes("..")
  );
}

/**
 * SSRF guard: only allow HTTPS downloads from raw.githubusercontent.com
 * on default port with no embedded credentials.
 */
export function isSafeGithubRawUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "raw.githubusercontent.com" &&
      parsed.port === "" &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

/**
 * Lightweight in-memory sliding-window rate limiter per client IP.
 * Trusts Vercel's edge-stripped headers rather than client-spoofable
 * leftmost x-forwarded-for entries.
 */
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 20;
const MAX_TRACKED_IPS = 5_000;
const ipRequestLog = new Map<string, number[]>();

export function getClientIp(request: Request): string {
  const vercelIp = request.headers.get("x-vercel-forwarded-for")?.trim();
  if (vercelIp) return vercelIp;

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    const rightmost = parts[parts.length - 1];
    if (rightmost) return rightmost;
  }

  return "unknown";
}

export function checkRateLimit(request: Request): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const ip = getClientIp(request);
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  if (ipRequestLog.size >= MAX_TRACKED_IPS && !ipRequestLog.has(ip)) {
    const oldestKey = ipRequestLog.keys().next().value;
    if (oldestKey !== undefined) {
      ipRequestLog.delete(oldestKey);
    }
  }

  const timestamps = (ipRequestLog.get(ip) ?? []).filter(
    (ts) => ts > windowStart
  );

  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000)
    );
    ipRequestLog.set(ip, timestamps);
    return { allowed: false, retryAfterSeconds };
  }

  timestamps.push(now);
  ipRequestLog.set(ip, timestamps);
  return { allowed: true, retryAfterSeconds: 0 };
}
