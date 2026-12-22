import "server-only";

import { Pool } from "pg";

const globalForPg = globalThis as typeof globalThis & { proofdexPool?: Pool };

export function getPool(): Pool | null {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return null;
  if (!globalForPg.proofdexPool) {
    globalForPg.proofdexPool = new Pool({
      connectionString,
      max: 4,
      idleTimeoutMillis: 10_000,
    });
  }
  return globalForPg.proofdexPool;
}
