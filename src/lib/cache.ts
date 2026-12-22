import "server-only";

import { getPool } from "@/lib/db";
import { cacheKey, shouldUseMockData } from "@/lib/normalize";
import type { CardData } from "@/lib/types";

const TTL_MS = 24 * 60 * 60 * 1000;

type MemoryEntry = { expiresAt: number; card: CardData };

const globalForCache = globalThis as typeof globalThis & {
  proofdexMemoryCache?: Map<string, MemoryEntry>;
};

function memoryCache(): Map<string, MemoryEntry> {
  if (!globalForCache.proofdexMemoryCache) {
    globalForCache.proofdexMemoryCache = new Map();
  }
  return globalForCache.proofdexMemoryCache;
}

export async function readCachedCard(
  handle: string,
  githubUsername: string | null,
): Promise<CardData | null> {
  const key = cacheKey(handle, githubUsername);
  const pool = getPool();

  if (pool) {
    const result = await pool.query<{ payload: CardData }>(
      `SELECT payload FROM cards WHERE cache_key = $1 AND expires_at > NOW()`,
      [key],
    );
    const payload = result.rows[0]?.payload;
    if (!payload) return null;
    if (!shouldUseMockData() && payload.isMock) return null;
    return { ...payload, cached: true };
  }

  const entry = memoryCache().get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    memoryCache().delete(key);
    return null;
  }
  if (!shouldUseMockData() && entry.card.isMock) {
    memoryCache().delete(key);
    return null;
  }
  return { ...entry.card, cached: true };
}

export async function writeCachedCard(card: CardData): Promise<void> {
  const key = cacheKey(card.handle, card.githubUsername);
  const stored: CardData = { ...card, cached: false };
  const pool = getPool();

  if (pool) {
    await pool.query(
      `INSERT INTO cards (cache_key, handle, github_username, payload, is_mock, created_at, expires_at)
       VALUES ($1, $2, $3, $4::jsonb, $5, NOW(), NOW() + INTERVAL '24 hours')
       ON CONFLICT (cache_key) DO UPDATE SET
         payload = EXCLUDED.payload,
         is_mock = EXCLUDED.is_mock,
         github_username = EXCLUDED.github_username,
         created_at = NOW(),
         expires_at = NOW() + INTERVAL '24 hours'`,
      [key, card.handle, card.githubUsername, JSON.stringify(stored), card.isMock],
    );
    return;
  }

  memoryCache().set(key, { expiresAt: Date.now() + TTL_MS, card: stored });
}
