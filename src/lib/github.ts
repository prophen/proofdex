import "server-only";

import type { GitHubProof, GitHubRepo } from "@/lib/types";

/**
 * GitHub public REST adapter.
 * Optional Authorization: Bearer ${GITHUB_TOKEN} raises rate limits.
 *
 * Endpoints:
 *   GET /users/{username}
 *   GET /users/{username}/repos?sort=updated&per_page=10
 *   GET /users/{username}/events/public?per_page=100
 *   GET /search/issues?q=author:{username}+is:pr
 */

const GITHUB_API = "https://api.github.com";

function githubHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "ProofDex",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

async function githubGet(path: string): Promise<unknown> {
  const response = await fetch(`${GITHUB_API}${path}`, {
    headers: githubHeaders(),
    cache: "no-store",
  });
  if (response.status === 404) {
    throw new Error("GitHub user not found");
  }
  if (!response.ok) {
    throw new Error(`GitHub ${path} failed with ${response.status}`);
  }
  return response.json();
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function parseRepo(value: unknown): GitHubRepo | null {
  const row = asRecord(value);
  if (!row) return null;
  const name = asString(row.name);
  if (!name) return null;
  return {
    name,
    fullName: asString(row.full_name, name),
    description: asString(row.description),
    url: asString(row.html_url),
    stars: asNumber(row.stargazers_count),
    language: asString(row.language),
    updatedAt: asString(row.updated_at),
  };
}

export async function fetchGitHubProof(username: string): Promise<GitHubProof> {
  const [userJson, reposJson, eventsJson, pullsJson] = await Promise.all([
    githubGet(`/users/${encodeURIComponent(username)}`),
    githubGet(
      `/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=10&type=owner`,
    ),
    githubGet(`/users/${encodeURIComponent(username)}/events/public?per_page=100`),
    githubGet(
      `/search/issues?q=${encodeURIComponent(`author:${username} is:pr is:public`)}&per_page=1`,
    ),
  ]);

  const user = asRecord(userJson) ?? {};
  const repos = Array.isArray(reposJson)
    ? reposJson
        .filter((repo) => asRecord(repo)?.private !== true)
        .map(parseRepo)
        .filter((repo): repo is GitHubRepo => Boolean(repo))
    : [];

  const events = Array.isArray(eventsJson) ? eventsJson : [];
  let recentCommits = 0;
  let recentPullRequests = 0;
  for (const event of events) {
    const row = asRecord(event);
    const type = asString(row?.type);
    if (type === "PushEvent") {
      const payload = asRecord(row?.payload);
      const sized = asNumber(payload?.size);
      const listed = Array.isArray(payload?.commits) ? payload.commits.length : 0;
      recentCommits += sized || listed || 1;
    }
    if (type === "PullRequestEvent") recentPullRequests += 1;
  }

  const pulls = asRecord(pullsJson);

  return {
    username: asString(user.login, username),
    displayName: asString(user.name, username),
    avatarUrl: asString(user.avatar_url),
    bio: asString(user.bio),
    publicRepos: asNumber(user.public_repos),
    followers: asNumber(user.followers),
    recentRepos: repos.filter((repo) => !repo.fullName.includes("/.")).slice(0, 6),
    recentCommits,
    recentPullRequests,
    totalPullRequests: asNumber(pulls?.total_count),
  };
}
