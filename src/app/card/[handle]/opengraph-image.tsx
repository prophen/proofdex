import { ImageResponse } from "next/og";
import { headers } from "next/headers";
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
  const headerStore = await headers();
  const forwarded =
    headerStore.get("x-vercel-forwarded-for") || headerStore.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || headerStore.get("x-real-ip") || "unknown";

  try {
    const card = await getCard({
      handleRaw: normalized,
      ip,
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
