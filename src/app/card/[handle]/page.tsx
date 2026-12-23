import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { CardExperience } from "@/components/card-experience";
import { CardGeneratedTracker } from "@/components/card-generated-tracker";
import { CardError, getCard } from "@/lib/card";
import { cardPath } from "@/lib/share";
import type { CardData } from "@/lib/types";

type CardPageProps = {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ gh?: string }>;
};

export async function generateMetadata({
  params,
  searchParams,
}: CardPageProps): Promise<Metadata> {
  const { handle } = await params;
  const { gh } = await searchParams;
  try {
    const card = await getCard({
      handleRaw: handle,
      githubRaw: gh,
      skipRateLimit: true,
      recordGeneration: false,
    });
    const title = card.isMock ? `${card.displayName} · Demo Data` : `${card.displayName} (@${card.handle})`;
    const description = `${card.isMock ? "Demo Data · " : ""}${card.rarity} ${card.archetype} · Talk-to-Ship ${card.talkToShipScore}/99 · ${card.githubLabel}`;
    const image = card.githubUsername
      ? `/api/og/${encodeURIComponent(card.handle)}?gh=${encodeURIComponent(card.githubUsername)}`
      : `/api/og/${encodeURIComponent(card.handle)}`;
    return {
      title,
      description,
      openGraph: { title, description, images: [image] },
      twitter: { card: "summary_large_image", title, description, images: [image] },
    };
  } catch {
    return { title: `@${handle}` };
  }
}

async function loadCard(handle: string, gh?: string): Promise<
  { card: CardData; error?: undefined } | { card?: undefined; error: string }
> {
  try {
    const headerStore = await headers();
    const forwarded =
      headerStore.get("x-vercel-forwarded-for") || headerStore.get("x-forwarded-for");
    const ip = forwarded?.split(",")[0]?.trim() || headerStore.get("x-real-ip") || "unknown";
    const card = await getCard({
      handleRaw: handle,
      githubRaw: gh,
      ip,
      referrer: headerStore.get("referer"),
      recordGeneration: true,
    });
    return { card };
  } catch (error) {
    const message = error instanceof CardError ? error.message : "Could not mint this card.";
    return { error: message };
  }
}

async function CardPageInner({ params, searchParams }: CardPageProps) {
  const { handle } = await params;
  const { gh } = await searchParams;
  const result = await loadCard(handle, gh);

  if (!result.card) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 px-5 py-16 text-center">
        <h1 className="font-serif text-3xl">Card unavailable</h1>
        <p className="text-stone-400">{result.error}</p>
        <Link href="/" className="text-amber-200 underline">
          Back to ProofDex
        </Link>
      </main>
    );
  }

  const card = result.card;
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center gap-8 px-5 py-10">
      <div className="flex w-full flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="font-serif text-2xl text-amber-100">
          ProofDex
        </Link>
        <p className="truncate text-sm text-stone-400">{cardPath(card)}</p>
      </div>
      <CardGeneratedTracker card={card} />
      <CardExperience card={card} />
    </main>
  );
}

export default function CardPage(props: CardPageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center text-stone-400">
          Minting card…
        </main>
      }
    >
      <CardPageInner {...props} />
    </Suspense>
  );
}
