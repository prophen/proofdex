import "server-only";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_FRESH_GENERATIONS = 8;

type Bucket = { timestamps: number[] };

const globalForLimit = globalThis as typeof globalThis & {
  proofdexRateLimit?: Map<string, Bucket>;
};

function buckets(): Map<string, Bucket> {
  if (!globalForLimit.proofdexRateLimit) {
    globalForLimit.proofdexRateLimit = new Map();
  }
  return globalForLimit.proofdexRateLimit;
}

export function checkFreshGenerationLimit(ip: string): {
  ok: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const key = ip || "unknown";
  const bucket = buckets().get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((stamp) => now - stamp < WINDOW_MS);

  if (bucket.timestamps.length >= MAX_FRESH_GENERATIONS) {
    const oldest = bucket.timestamps[0] ?? now;
    buckets().set(key, bucket);
    return {
      ok: false,
      retryAfterSeconds: Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000)),
    };
  }

  bucket.timestamps.push(now);
  buckets().set(key, bucket);
  return { ok: true, retryAfterSeconds: 0 };
}
