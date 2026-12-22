import Link from "next/link";
import { buildCardData } from "@/lib/derive";
import { getMockBundle, SHOWCASE_HANDLES } from "@/lib/mock";
import { TradingCard } from "@/components/trading-card";

export function ShowcaseGallery() {
  const cards = SHOWCASE_HANDLES.map((handle) => {
    const github = handle === "docs_wizard" ? null : handle;
    const mock = getMockBundle(handle, github);
    return buildCardData({
      handle,
      githubUsername: github,
      profile: mock.profile,
      posts: mock.posts,
      github: mock.github,
      isMock: true,
    });
  });

  return (
    <section className="w-full">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-amber-200/80">Showcase</p>
          <h2 className="font-serif text-3xl text-stone-50">Fictional example cards</h2>
        </div>
        <p className="max-w-sm text-sm text-stone-400">
          These demo builders are invented for the gallery. They are not real people or companies.
        </p>
      </div>
      <div className="grid gap-8 md:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.handle}
            href={
              card.githubUsername
                ? `/card/${card.handle}?gh=${card.githubUsername}`
                : `/card/${card.handle}`
            }
            className="flex flex-col items-center gap-3"
          >
            <TradingCard card={card} mode="retro" />
            <span className="text-sm text-stone-300">@{card.handle}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
