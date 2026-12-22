import { timingSafeEqual } from "node:crypto";
import { readStatsSummary } from "@/lib/events";

function secretsMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function readProvidedSecret(request: Request): string | null {
  const header = request.headers.get("x-stats-secret");
  if (header) return header;
  const auth = request.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }
  return null;
}

export async function GET(request: Request) {
  const expected = process.env.STATS_SECRET;
  if (!expected) {
    return Response.json(
      { error: "STATS_SECRET is not configured" },
      { status: 503 },
    );
  }

  const provided = readProvidedSecret(request);
  if (!provided || !secretsMatch(provided, expected)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const stats = await readStatsSummary();
  return Response.json(stats);
}
