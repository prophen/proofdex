import "server-only";

import { createHash } from "node:crypto";

const BOT_RE =
  /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|linkedinbot|twitterbot|embedly|quora link preview|pinterest|redditbot|applebot|semrush|ahrefs|gptbot|claudebot/i;

export function isBotUserAgent(userAgent: string | null): boolean {
  if (!userAgent) return false;
  return BOT_RE.test(userAgent);
}

export function clientIp(request: Request): string {
  // Prefer platform-set headers. On Vercel these are overwritten by the proxy.
  const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
  if (vercelForwarded) return vercelForwarded.split(",")[0]?.trim() || "unknown";
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "unknown";
}

export function visitorHash(ip: string): string {
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.VISITOR_HASH_SALT || "proofdex-local-dev-salt";
  return createHash("sha256").update(`${ip}|${day}|${salt}`).digest("hex");
}
