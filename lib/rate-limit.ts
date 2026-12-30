/**
 * Best-effort, in-memory per-IP rate limiting for the demo API.
 *
 * LIMITATIONS (documented intentionally):
 * - State lives in this Node.js process only. It resets on restart and is not
 *   shared between instances.
 * - Behind multiple serverless/edge instances, each instance enforces its own
 *   counter, so the effective limit is higher than 10/minute.
 * - Production-grade distributed rate limiting would require Redis or another
 *   shared store (for example Upstash Redis, or a gateway-level limiter).
 * - The client IP is read from forwarding headers and is used ONLY as an
 *   in-memory bucket key. It is never logged, stored, or returned.
 */

export const RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_MAX_REQUESTS = 10;
const MAX_TRACKED_KEYS = 5_000;

const buckets = new Map<string, number[]>();

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  /** Seconds until the bucket frees up again (0 when the request is allowed). */
  retryAfterSeconds: number;
}

function pruneStale(now: number): void {
  if (buckets.size === 0) return;

  const cutoff = now - RATE_LIMIT_WINDOW_MS;

  for (const [key, timestamps] of buckets) {
    const fresh = timestamps.filter((timestamp) => timestamp > cutoff);
    if (fresh.length === 0) {
      buckets.delete(key);
    } else {
      buckets.set(key, fresh);
    }
  }

  // Hard cap on memory usage. In a demo this is fine; a shared store would be
  // used in production.
  if (buckets.size > MAX_TRACKED_KEYS) {
    buckets.clear();
  }
}

/**
 * Records a request for `key` and reports whether it is within the limit.
 */
export function checkRateLimit(
  key: string,
  now: number = Date.now(),
): RateLimitResult {
  pruneStale(now);

  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const existing = (buckets.get(key) ?? []).filter((timestamp) => timestamp > cutoff);

  if (existing.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = existing[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000),
    );
    buckets.set(key, existing);

    return {
      allowed: false,
      limit: RATE_LIMIT_MAX_REQUESTS,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  const timestamps = [...existing, now];
  buckets.set(key, timestamps);

  return {
    allowed: true,
    limit: RATE_LIMIT_MAX_REQUESTS,
    remaining: Math.max(0, RATE_LIMIT_MAX_REQUESTS - timestamps.length),
    retryAfterSeconds: 0,
  };
}

/** Extracts a client IP for rate-limit bucketing only. Never logged or echoed. */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }

  const realIp = request.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim().slice(0, 64) || "unknown";
  }

  return "unknown";
}

/** Test helper: clears all in-memory buckets. */
export function resetRateLimitStore(): void {
  buckets.clear();
}