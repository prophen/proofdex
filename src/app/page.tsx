import { HeroForm } from "@/components/hero-form";
import { ShowcaseGallery } from "@/components/showcase-gallery";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-5 py-12">
      <header className="flex items-center justify-between">
        <p className="font-serif text-2xl tracking-wide text-amber-100">ProofDex</p>
        <p className="text-xs uppercase tracking-[0.22em] text-stone-500">
          Break the Feed
        </p>
      </header>

      <section className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-amber-200">
            X + optional GitHub
          </p>
          <h1 className="mt-3 max-w-xl font-serif text-5xl leading-tight text-stone-50">
            Mint a trading card from the work you actually shipped.
          </h1>
          <p className="mt-4 max-w-lg text-lg text-stone-400">
            One dataset, two views: a holographic card for the feed, and a clean
            proof-of-work face for portfolios. GitHub is optional. Demo mode works
            without API keys.
          </p>
        </div>
        <HeroForm />
      </section>

      <ShowcaseGallery />
    </main>
  );
}
