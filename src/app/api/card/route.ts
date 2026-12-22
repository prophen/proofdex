import { CardError, getCard, parseCardQuery } from "@/lib/card";
import { requestMeta } from "@/lib/request";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = parseCardQuery(url);
  return mint(request, query.handle, query.github);
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    handle?: string;
    gh?: string;
    github?: string;
  };
  return mint(request, body.handle ?? null, body.gh ?? body.github ?? null);
}

async function mint(
  request: Request,
  handle: string | null,
  github: string | null,
) {
  if (!handle) {
    return Response.json({ error: "handle is required" }, { status: 400 });
  }

  const meta = requestMeta(request);
  try {
    const card = await getCard({
      handleRaw: handle,
      githubRaw: github,
      ip: meta.ip,
      referrer: meta.referrer,
    });
    return Response.json(card);
  } catch (error) {
    if (error instanceof CardError) {
      const headers = error.retryAfterSeconds
        ? { "Retry-After": String(error.retryAfterSeconds) }
        : undefined;
      return Response.json({ error: error.message }, { status: error.status, headers });
    }
    return Response.json({ error: "Could not mint card" }, { status: 500 });
  }
}
