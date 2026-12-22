/**
 * Small fixed-window rate limiter held in memory. It protects one server
 * instance from floods; for several instances, swap in Redis or similar.
 */
export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  function sweep(now: number) {
    if (hits.size < 10_000) return;
    for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
  }

  return {
    /** Records a hit and returns true when the key is over its limit. */
    hit(key: string): boolean {
      const now = Date.now();
      sweep(now);
      const entry = hits.get(key);
      if (!entry || entry.resetAt <= now) {
        hits.set(key, { count: 1, resetAt: now + windowMs });
        return false;
      }
      entry.count += 1;
      return entry.count > limit;
    },
    isLimited(key: string): boolean {
      const entry = hits.get(key);
      return !!entry && entry.resetAt > Date.now() && entry.count >= limit;
    },
    reset(key: string) {
      hits.delete(key);
    },
  };
}
