import { ApiError } from "./api";

type Bucket = { count: number; resetAt: number };

const globalForLimits = globalThis as typeof globalThis & {
  __hatchRateLimits?: Map<string, Bucket>;
};

const buckets =
  globalForLimits.__hatchRateLimits ??
  (globalForLimits.__hatchRateLimits = new Map<string, Bucket>());

const MAX_KEYS = 20_000;

function sweep(now: number) {
  if (buckets.size < MAX_KEYS) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

/**
 * Fixed-window rate limiter. This is deliberately in-process: it protects a
 * single Node instance. Multi-instance deployments should back this with Redis
 * or the hosting platform's rate limiter. Limits are conservative and never
 * used as a substitute for authorization.
 */
export function enforceRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): void {
  if (process.env.HATCH_DISABLE_RATE_LIMIT === "1") return;
  const now = Date.now();
  sweep(now);
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (existing.count >= limit) {
    const retryAfter = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Too many requests. Take a breath and try again shortly.",
      undefined,
      { "Retry-After": String(retryAfter) },
    );
  }
  existing.count += 1;
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "local";
}

export function rateLimitKey(scope: string, request: Request, extra = ""): string {
  return `${scope}:${clientIp(request)}:${extra}`;
}
