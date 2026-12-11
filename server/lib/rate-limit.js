/**
 * Small in-memory fixed-window limiter. The deployment target is a single
 * Render instance, so this is a real per-IP limit, not a shared-cache guess.
 * If Billfold ever scales horizontally, swap this for Upstash Redis.
 */
const buckets = new Map();

setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.reset <= now) buckets.delete(key);
  }
}, 60_000).unref();

export function rateLimit({ name, windowMs, max }) {
  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || "unknown";
    const key = `${name}:${ip}`;
    const now = Date.now();
    let bucket = buckets.get(key);

    if (!bucket || bucket.reset <= now) {
      bucket = { count: 0, reset: now + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(0, max - bucket.count);
    res.setHeader("RateLimit-Limit", String(max));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(Math.ceil(bucket.reset / 1000)));

    if (bucket.count > max) {
      const retry = Math.ceil((bucket.reset - now) / 1000);
      res.setHeader("Retry-After", String(retry));
      return res.status(429).json({
        error: "Too many requests from this address. Give it a few minutes and try again.",
        retryAfter: retry,
      });
    }
    return next();
  };
}
