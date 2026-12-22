import "server-only";

import { getPool } from "@/lib/db";
import type { CardEventType } from "@/lib/types";

export type EventInsert = {
  eventType: CardEventType;
  handle?: string | null;
  hasGithub: boolean;
  visitorHash?: string | null;
  referrer?: string | null;
  isMock: boolean;
};

export async function recordEvent(event: EventInsert): Promise<void> {
  const pool = getPool();
  if (!pool) return;

  await pool.query(
    `INSERT INTO events (event_type, handle, has_github, visitor_hash, referrer, is_mock)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      event.eventType,
      event.handle ?? null,
      event.hasGithub,
      event.visitorHash ?? null,
      event.referrer ?? null,
      event.isMock,
    ],
  );
}

export type StatsBreakdown = {
  unique_visitors: number;
  cards_generated: number;
  downloads: number;
  shares: number;
};

export type StatsSummary = StatsBreakdown & {
  by_github: {
    with_github: StatsBreakdown;
    without_github: StatsBreakdown;
  };
  database: "connected" | "unset";
};

const EMPTY: StatsBreakdown = {
  unique_visitors: 0,
  cards_generated: 0,
  downloads: 0,
  shares: 0,
};

async function summarize(hasGithub: boolean | null): Promise<StatsBreakdown> {
  const pool = getPool();
  if (!pool) return { ...EMPTY };

  const githubClause =
    hasGithub === null ? "" : "AND has_github = $1";
  const params = hasGithub === null ? [] : [hasGithub];

  const result = await pool.query<{
    unique_visitors: string;
    cards_generated: string;
    downloads: string;
    shares: string;
  }>(
    `SELECT
       COUNT(DISTINCT visitor_hash) FILTER (WHERE visitor_hash IS NOT NULL) AS unique_visitors,
       COUNT(*) FILTER (WHERE event_type = 'card_generated') AS cards_generated,
       COUNT(*) FILTER (WHERE event_type = 'card_downloaded') AS downloads,
       COUNT(*) FILTER (WHERE event_type = 'share_clicked') AS shares
     FROM events
     WHERE is_mock = FALSE
     ${githubClause}`,
    params,
  );

  const row = result.rows[0];
  return {
    unique_visitors: Number(row?.unique_visitors ?? 0),
    cards_generated: Number(row?.cards_generated ?? 0),
    downloads: Number(row?.downloads ?? 0),
    shares: Number(row?.shares ?? 0),
  };
}

export async function readStatsSummary(): Promise<StatsSummary> {
  if (!getPool()) {
    return {
      ...EMPTY,
      by_github: { with_github: { ...EMPTY }, without_github: { ...EMPTY } },
      database: "unset",
    };
  }

  const [all, withGithub, withoutGithub] = await Promise.all([
    summarize(null),
    summarize(true),
    summarize(false),
  ]);

  return {
    ...all,
    by_github: {
      with_github: withGithub,
      without_github: withoutGithub,
    },
    database: "connected",
  };
}
