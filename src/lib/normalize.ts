const HANDLE_RE = /^[A-Za-z0-9_]{1,15}$/;
// GitHub logins are typically alphanumeric plus hyphens. Underscores are allowed
// here so fictional demo handles like pixel_builder can be linked in mock mode.
const GITHUB_RE = /^[A-Za-z0-9](?:[A-Za-z0-9_-]{0,37}[A-Za-z0-9])?$/;

export function normalizeHandle(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^@+/, "").toLowerCase();
  if (!HANDLE_RE.test(cleaned)) return null;
  return cleaned;
}

export function normalizeGitHubUsername(
  raw: string | null | undefined,
): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^@+/, "");
  if (!cleaned) return null;
  if (!GITHUB_RE.test(cleaned)) return null;
  return cleaned;
}

export function cacheKey(handle: string, githubUsername: string | null): string {
  const mode = shouldUseMockData() ? "mock" : "live";
  return `${mode}::${handle}::${githubUsername?.toLowerCase() ?? ""}`;
}

export function shouldUseMockData(): boolean {
  if (process.env.USE_MOCK_DATA === "true") return true;
  return !process.env.MINDCASE_API_KEY;
}
