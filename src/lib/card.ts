import "server-only";

import { connection } from "next/server";
import { readCachedCard, writeCachedCard } from "@/lib/cache";
import { buildCardData } from "@/lib/derive";
import { recordEvent } from "@/lib/events";
import { fetchGitHubProof } from "@/lib/github";
import {
  fetchMindcaseGitHubRepos,
  fetchMindcaseProfile,
  fetchMindcaseTweets,
  githubProofFromMindcaseRepos,
} from "@/lib/mindcase";
import { getMockBundle, SHOWCASE_HANDLES } from "@/lib/mock";
import {
  cacheKey,
  normalizeGitHubUsername,
  normalizeHandle,
  shouldUseMockData,
} from "@/lib/normalize";
import { checkFreshGenerationLimit } from "@/lib/rate-limit";
import type { CardData, GitHubProof } from "@/lib/types";
import { visitorHash } from "@/lib/visitor";

export class CardError extends Error {
  status: number;
  retryAfterSeconds?: number;

  constructor(message: string, status: number, retryAfterSeconds?: number) {
    super(message);
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

async function loadGitHub(username: string): Promise<GitHubProof | null> {
  try {
    return await fetchGitHubProof(username);
  } catch {
    try {
      const repos = await fetchMindcaseGitHubRepos(username);
      if (repos.length === 0) return null;
      return githubProofFromMindcaseRepos(username, repos);
    } catch {
      return null;
    }
  }
}

async function buildFreshCard(
  handle: string,
  githubUsername: string | null,
): Promise<CardData> {
  if (shouldUseMockData()) {
    const mock = getMockBundle(handle, githubUsername);
    return buildCardData({
      handle,
      githubUsername,
      profile: mock.profile,
      posts: mock.posts,
      github: mock.github,
      isMock: true,
      generatedAt: new Date().toISOString(),
    });
  }

  try {
    const [profile, posts, github] = await Promise.all([
      fetchMindcaseProfile(handle),
      fetchMindcaseTweets(handle),
      githubUsername ? loadGitHub(githubUsername) : Promise.resolve(null),
    ]);

    return buildCardData({
      handle,
      githubUsername,
      profile: {
        ...profile,
        avatarUrl: profile.avatarUrl || github?.avatarUrl || "",
      },
      posts,
      github,
      isMock: false,
      generatedAt: new Date().toISOString(),
    });
  } catch {
    const mock = getMockBundle(handle, githubUsername);
    return buildCardData({
      handle,
      githubUsername,
      profile: mock.profile,
      posts: mock.posts,
      github: mock.github,
      isMock: true,
      generatedAt: new Date().toISOString(),
    });
  }
}

export async function getCard(options: {
  handleRaw: string;
  githubRaw?: string | null;
  ip?: string;
  referrer?: string | null;
  skipRateLimit?: boolean;
  recordGeneration?: boolean;
}): Promise<CardData> {
  await connection();

  const handle = normalizeHandle(options.handleRaw);
  if (!handle) {
    throw new CardError("Enter a valid X handle.", 400);
  }

  const githubUsername = options.githubRaw
    ? normalizeGitHubUsername(options.githubRaw)
    : null;
  if (options.githubRaw && !githubUsername) {
    throw new CardError("Enter a valid GitHub username.", 400);
  }

  // Never serve a cached live identity or fetch real data for gallery handles.
  if (SHOWCASE_HANDLES.some((name) => name === handle)) {
    return buildCardData({
      handle,
      githubUsername,
      ...getMockBundle(handle, githubUsername),
      isMock: true,
    });
  }

  const cached = await readCachedCard(handle, githubUsername);
  if (cached) return cached;

  const key = cacheKey(handle, githubUsername);
  const pending = inflight().get(key);
  if (pending) return pending;

  const work = mintFreshCard({
    handle,
    githubUsername,
    ip: options.ip,
    referrer: options.referrer,
    skipRateLimit: options.skipRateLimit,
    recordGeneration: options.recordGeneration,
  }).finally(() => {
    inflight().delete(key);
  });
  inflight().set(key, work);
  return work;
}

const globalForInflight = globalThis as typeof globalThis & {
  proofdexInflight?: Map<string, Promise<CardData>>;
};

function inflight(): Map<string, Promise<CardData>> {
  if (!globalForInflight.proofdexInflight) {
    globalForInflight.proofdexInflight = new Map();
  }
  return globalForInflight.proofdexInflight;
}

async function mintFreshCard(options: {
  handle: string;
  githubUsername: string | null;
  ip?: string;
  referrer?: string | null;
  skipRateLimit?: boolean;
  recordGeneration?: boolean;
}): Promise<CardData> {
  const cached = await readCachedCard(options.handle, options.githubUsername);
  if (cached) return cached;

  if (!options.skipRateLimit) {
    const limit = checkFreshGenerationLimit(options.ip || "unknown");
    if (!limit.ok) {
      throw new CardError(
        "Too many new cards from this network. Try again shortly.",
        429,
        limit.retryAfterSeconds,
      );
    }
  }

  const card = await buildFreshCard(options.handle, options.githubUsername);
  await writeCachedCard(card);

  if (options.recordGeneration !== false) {
    await recordEvent({
      eventType: "card_generated",
      handle: options.handle,
      hasGithub: Boolean(options.githubUsername),
      visitorHash: visitorHash(options.ip || "unknown"),
      referrer: options.referrer ?? null,
      isMock: card.isMock,
    }).catch(() => undefined);
  }

  return card;
}

export function parseCardQuery(url: URL): { handle: string | null; github: string | null } {
  return {
    handle: url.searchParams.get("handle") ?? url.searchParams.get("h"),
    github: url.searchParams.get("gh") ?? url.searchParams.get("github"),
  };
}
