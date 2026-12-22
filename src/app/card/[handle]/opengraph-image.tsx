import { ImageResponse } from "next/og";
import { getCard } from "@/lib/card";
import { OgCardImage } from "@/lib/og-card";
import { getMockBundle } from "@/lib/mock";
import { buildCardData } from "@/lib/derive";
import { normalizeHandle } from "@/lib/normalize";

export const alt = "ProofDex card preview";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const normalized = normalizeHandle(handle) ?? "pixel_builder";

  try {
    const card = await getCard({
      handleRaw: normalized,
      skipRateLimit: true,
      recordGeneration: false,
    });
    return new ImageResponse(<OgCardImage card={card} />, { ...size });
  } catch {
    const mock = getMockBundle(normalized, null);
    const card = buildCardData({
      handle: normalized,
      githubUsername: null,
      profile: mock.profile,
      posts: mock.posts,
      github: mock.github,
      isMock: true,
    });
    return new ImageResponse(<OgCardImage card={card} />, { ...size });
  }
}
