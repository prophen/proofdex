import "server-only";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_FRESH_GENERATIONS = 8;
const MAX_EVENTS = 60;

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

function prune(store: Map<string, Bucket>, now: number) {
  for (const [key, bucket] of store) {
    bucket.timestamps = bucket.timestamps.filter((stamp) => now - stamp < WINDOW_MS);
    if (bucket.timestamps.length === 0) store.delete(key);
  }
}

function checkLimit(
  store: Map<string, Bucket>,
  ip: string,
  max: number,
): {
  ok: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  prune(store, now);
  const key = ip || "unknown";
  const bucket = store.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((stamp) => now - stamp < WINDOW_MS);

  if (bucket.timestamps.length >= max) {
    const oldest = bucket.timestamps[0] ?? now;
    store.set(key, bucket);
    return {
      ok: false,
      retryAfterSeconds: Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000)),
    };
  }

  bucket.timestamps.push(now);
  store.set(key, bucket);
  return { ok: true, retryAfterSeconds: 0 };
}

export function checkFreshGenerationLimit(ip: string): {
  ok: boolean;
  retryAfterSeconds: number;
} {
  return checkLimit(buckets(), ip, MAX_FRESH_GENERATIONS);
}

const globalForEvents = globalThis as typeof globalThis & {
  proofdexEventLimit?: Map<string, Bucket>;
};

export function checkEventLimit(ip: string): {
  ok: boolean;
  retryAfterSeconds: number;
} {
  if (!globalForEvents.proofdexEventLimit) {
    globalForEvents.proofdexEventLimit = new Map();
  }
  return checkLimit(globalForEvents.proofdexEventLimit, ip, MAX_EVENTS);
}
