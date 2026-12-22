import { ImageResponse } from "next/og";
import { getCard } from "@/lib/card";
import { buildCardData } from "@/lib/derive";
import { getMockBundle } from "@/lib/mock";
import { normalizeHandle } from "@/lib/normalize";
import { OgCardImage } from "@/lib/og-card";
import { clientIp } from "@/lib/visitor";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ handle: string }> },
) {
  const { handle } = await params;
  const url = new URL(request.url);
  const github = url.searchParams.get("gh");
  const normalized = normalizeHandle(handle) ?? "pixel_builder";

  try {
    const card = await getCard({
      handleRaw: normalized,
      githubRaw: github,
      ip: clientIp(request),
      recordGeneration: false,
    });
    return new ImageResponse(<OgCardImage card={card} />, {
      width: 1200,
      height: 630,
    });
  } catch {
    const mock = getMockBundle(normalized, github);
    const card = buildCardData({
      handle: normalized,
      githubUsername: github,
      profile: mock.profile,
      posts: mock.posts,
      github: mock.github,
      isMock: true,
    });
    return new ImageResponse(<OgCardImage card={card} />, {
      width: 1200,
      height: 630,
    });
  }
}
