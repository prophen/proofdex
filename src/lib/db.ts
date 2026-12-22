import "server-only";

import { Pool } from "pg";

const globalForPg = globalThis as typeof globalThis & { proofdexPool?: Pool };

export function getPool(): Pool | null {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return null;
  if (!globalForPg.proofdexPool) {
    const pool = new Pool({
      connectionString,
      max: 4,
      idleTimeoutMillis: 10_000,
    });
    pool.on("error", (error) => {
      console.error("Unexpected idle PostgreSQL connection error", error.message);
    });
    globalForPg.proofdexPool = pool;
  }
  return globalForPg.proofdexPool;
}
