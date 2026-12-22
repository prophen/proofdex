import { recordEvent } from "@/lib/events";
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

  const body = (await request.json().catch(() => null)) as {
    event_type?: string;
    handle?: string;
    has_github?: boolean;
    is_mock?: boolean;
  } | null;

  if (!body?.event_type || !ALLOWED.includes(body.event_type as CardEventType)) {
    return Response.json({ error: "Unsupported event_type" }, { status: 400 });
  }

  await recordEvent({
    eventType: body.event_type as CardEventType,
    handle: body.handle ?? null,
    hasGithub: Boolean(body.has_github),
    visitorHash: visitorHash(clientIp(request)),
    referrer: request.headers.get("referer"),
    isMock: Boolean(body.is_mock),
  }).catch(() => undefined);

  return Response.json({ ok: true });
}
