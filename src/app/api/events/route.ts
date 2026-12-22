import { checkEventLimit } from "@/lib/rate-limit";
import { recordEvent } from "@/lib/events";
import { normalizeHandle, shouldUseMockData } from "@/lib/normalize";
import type { CardEventType } from "@/lib/types";
import { isBotUserAgent, visitorHash, clientIp } from "@/lib/visitor";

const ALLOWED: CardEventType[] = [
  "card_mode_switched",
  "card_downloaded",
  "share_clicked",
];

export async function POST(request: Request) {
  const userAgent = request.headers.get("user-agent");
  if (isBotUserAgent(userAgent)) {
    return Response.json({ ok: true, skipped: "bot" });
  }

  const ip = clientIp(request);
  const limit = checkEventLimit(ip);
  if (!limit.ok) {
    return Response.json(
      { error: "Too many events" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    event_type?: string;
    handle?: string;
    has_github?: boolean;
    is_mock?: boolean;
  } | null;

  if (!body?.event_type || !ALLOWED.includes(body.event_type as CardEventType)) {
    return Response.json({ error: "Unsupported event_type" }, { status: 400 });
  }

  const handle = normalizeHandle(body.handle);
  if (!handle) {
    return Response.json({ error: "Valid handle is required" }, { status: 400 });
  }

  await recordEvent({
    eventType: body.event_type as CardEventType,
    handle,
    hasGithub: Boolean(body.has_github),
    visitorHash: visitorHash(ip),
    referrer: request.headers.get("referer"),
    isMock: shouldUseMockData() || Boolean(body.is_mock),
  }).catch(() => undefined);

  return Response.json({ ok: true });
}
