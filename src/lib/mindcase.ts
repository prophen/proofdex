import "server-only";

import type { GitHubProof, GitHubRepo, XPost, XProfile } from "@/lib/types";

/**
 * Mindcase adapter.
 *
 * Live calls use:
 *   POST https://api.mindcase.co/v1/data/{group}/{slug}/run?wait=true
 *   Authorization: Bearer ${MINDCASE_API_KEY}
 *   body: { params: { ... } }
 *
 * Verify request params and response `apiField` names against:
 *   https://docs.mindcase.co/apis
 *   https://mindcase.co/api/twitter/profiles.md
 *   https://mindcase.co/api/twitter/tweets.md
 *   https://mindcase.co/api/github/repositories.md
 *
 * Documented mappings used here (camelCase output fields):
 *   twitter/profiles  params.inputs = [handle]
 *     username, displayName, bio, profilePicture, followers, following, tweets, location, website, blueVerified
 *   twitter/tweets    params.inputs = handle, params.maxResults ≈ 36
 *     tweetId, tweetText, postedDate, likes, retweets, replies, views, isReply
 *   github/repositories  params.query = `user:${username}` (search; filter owner client-side)
 *     name, fullName, description, url, stars, language, updatedAt, owner
 *
 * Schemas should be re-checked once a real MINDCASE_API_KEY is available.
 */

const BASE_URL = "https://api.mindcase.co";

type MindcaseRunResponse = {
  job_id?: string;
  status?: string;
  data?: unknown;
  truncated?: boolean;
  error?: unknown;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function asString(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return fallback;
}

function asBoolean(value: unknown): boolean {
  return value === true || value === "true";
}

function rowsFrom(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.map(asRecord).filter((row): row is Record<string, unknown> => Boolean(row));
  }
  const record = asRecord(payload);
  if (!record) return [];
  if (Array.isArray(record.data)) return rowsFrom(record.data);
  return [];
}

async function mindcaseFetch(path: string, init?: RequestInit): Promise<unknown> {
  const key = process.env.MINDCASE_API_KEY;
  if (!key) {
    throw new Error("MINDCASE_API_KEY is not set");
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(`Mindcase ${path} failed with ${response.status}`);
  }
  return json;
}

async function pollJob(jobId: string): Promise<unknown[]> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const json = asRecord(await mindcaseFetch(`/v1/jobs/${jobId}/results`));
    const status = asString(json?.status);
    if (status === "completed") return rowsFrom(json);
    if (status === "failed" || status === "cancelled" || status === "rejected_balance") {
      throw new Error(`Mindcase job ${jobId} ${status}`);
    }
  }
  throw new Error(`Mindcase job ${jobId} timed out`);
}

async function runAgent(agentId: string, params: Record<string, unknown>): Promise<Record<string, unknown>[]> {
  const json = asRecord(
    await mindcaseFetch(`/v1/data/${agentId}/run?wait=true`, {
      method: "POST",
      body: JSON.stringify({ params }),
    }),
  ) as MindcaseRunResponse | null;

  if (!json) throw new Error(`Mindcase ${agentId} returned an empty body`);
  if (json.status === "completed" && !json.truncated) return rowsFrom(json.data ?? json);
  if (json.job_id && (
    json.status === "running" || json.status === "queued" ||
    (json.status === "completed" && json.truncated)
  )) {
    return rowsFrom(await pollJob(json.job_id));
  }
  throw new Error(`Mindcase ${agentId} did not complete: ${json.status ?? "unknown"}`);
}

export function parseXProfile(row: Record<string, unknown>, fallbackHandle: string): XProfile {
  const username = asString(row.username, fallbackHandle).replace(/^@/, "");
  return {
    username,
    displayName: asString(row.displayName, username),
    bio: asString(row.bio),
    avatarUrl: asString(row.profilePicture) || asString(row.avatarUrl),
    followers: asNumber(row.followers),
    following: asNumber(row.following),
    tweetCount: asNumber(row.tweets, asNumber(row.tweetCount)),
    location: asString(row.location),
    website: asString(row.website),
    verified: asBoolean(row.blueVerified ?? row.verified),
  };
}

export function parseXPost(row: Record<string, unknown>): XPost | null {
  const text = asString(row.tweetText) || asString(row.text);
  if (!text.trim()) return null;
  return {
    id: asString(row.tweetId) || asString(row.id) || text.slice(0, 12),
    text,
    postedAt: asString(row.postedDate) || asString(row.createdAt),
    likes: asNumber(row.likes),
    retweets: asNumber(row.retweets),
    replies: asNumber(row.replies),
    views: asNumber(row.views),
    isReply: asBoolean(row.isReply),
  };
}

export function parseMindcaseRepo(row: Record<string, unknown>): GitHubRepo | null {
  const name = asString(row.name);
  const owner = asString(row.owner);
  const fullName = asString(row.fullName) || (owner && name ? `${owner}/${name}` : name);
  if (!name && !fullName) return null;
  const url = asString(row.url);
  return {
    name: name || fullName.split("/")[1] || fullName,
    fullName,
    description: asString(row.description),
    url: url.startsWith("http") ? url : url ? `https://${url}` : "",
    stars: asNumber(row.stars),
    language: asString(row.language),
    updatedAt: asString(row.updatedAt) || asString(row.pushedAt),
  };
}

export async function fetchMindcaseProfile(handle: string): Promise<XProfile> {
  const rows = await runAgent("twitter/profiles", { inputs: [handle], maxResults: 1 });
  const row = rows[0];
  if (!row || asString(row.username).replace(/^@/, "").toLowerCase() !== handle.toLowerCase()) {
    throw new Error(`No matching Mindcase profile for @${handle}`);
  }
  return parseXProfile(row, handle);
}

export async function fetchMindcaseTweets(handle: string): Promise<XPost[]> {
  // twitter/tweets `inputs` is documented as a handle string; maxResults caps credit spend.
  const rows = await runAgent("twitter/tweets", { inputs: handle, maxResults: 36 });
  return rows.map(parseXPost).filter((post): post is XPost => Boolean(post));
}

export async function fetchMindcaseGitHubRepos(username: string): Promise<GitHubRepo[]> {
  // github/repositories is a keyword search API. Query user:USERNAME, then keep matching owners.
  const rows = await runAgent("github/repositories", {
    query: `user:${username}`,
    sort: "updated",
    order: "desc",
    maxResults: 10,
  });
  return rows
    .map(parseMindcaseRepo)
    .filter((repo): repo is GitHubRepo => Boolean(repo))
    .filter((repo) => repo.fullName.toLowerCase().startsWith(`${username.toLowerCase()}/`));
}

export function githubProofFromMindcaseRepos(
  username: string,
  repos: GitHubRepo[],
): GitHubProof {
  return {
    username,
    displayName: username,
    avatarUrl: "",
    bio: "",
    publicRepos: repos.length,
    followers: 0,
    recentRepos: repos,
    recentCommits: 0,
    recentPullRequests: 0,
    totalPullRequests: 0,
  };
}
