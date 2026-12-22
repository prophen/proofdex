import "server-only";

import { getPool } from "@/lib/db";
import { cacheKey, shouldUseMockData } from "@/lib/normalize";
import type { CardData } from "@/lib/types";

const TTL_MS = 24 * 60 * 60 * 1000;
const FALLBACK_TTL_MS = 10 * 60 * 1000;

function cacheTtlMs(card: CardData): number {
  if (!shouldUseMockData() && card.isMock) return FALLBACK_TTL_MS;
  return TTL_MS;
}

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
    return payload ? { ...payload, cached: true } : null;
  }

  const entry = memoryCache().get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    memoryCache().delete(key);
    return null;
  }
  return { ...entry.card, cached: true };
}

export async function writeCachedCard(card: CardData): Promise<void> {
  const key = cacheKey(card.handle, card.githubUsername);
  const stored: CardData = { ...card, cached: false };
  const ttlMs = cacheTtlMs(card);
  const pool = getPool();

  if (pool) {
    await pool.query(
      `INSERT INTO cards (cache_key, handle, github_username, payload, is_mock, created_at, expires_at)
       VALUES ($1, $2, $3, $4::jsonb, $5, NOW(), NOW() + ($6::int * INTERVAL '1 millisecond'))
       ON CONFLICT (cache_key) DO UPDATE SET
         payload = EXCLUDED.payload,
         is_mock = EXCLUDED.is_mock,
         github_username = EXCLUDED.github_username,
         created_at = NOW(),
         expires_at = NOW() + ($6::int * INTERVAL '1 millisecond')
       WHERE cards.expires_at <= NOW() OR cards.is_mock = TRUE OR EXCLUDED.is_mock = FALSE`,
      [key, card.handle, card.githubUsername, JSON.stringify(stored), card.isMock, ttlMs],
    );
    return;
  }

  const existing = memoryCache().get(key);
  if (existing && existing.expiresAt > Date.now() && !existing.card.isMock && card.isMock) {
    return;
  }
  memoryCache().set(key, { expiresAt: Date.now() + ttlMs, card: stored });
}
