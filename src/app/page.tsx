import { Brand } from "@/components/brand";
import { HeroForm } from "@/components/hero-form";
import { ShowcaseGallery } from "@/components/showcase-gallery";

export default function HomePage() {
  return (
    <main className="mx-auto w-[94%] max-w-[1480px] pb-16">
      <Brand />
      <section className="grid items-center gap-6 rounded-3xl bg-[#211d47] p-5 md:grid-cols-2 md:p-10">
        <div>
          <h1 className="max-w-lg text-4xl font-bold tracking-tight md:text-6xl">
            Which creature <span className="text-[#74f9e4]">are you?</span>
          </h1>
          <p className="mt-4 max-w-md text-lg text-indigo-100">
            Turn your X posts into a trading card. Add GitHub to show what you’ve shipped.
          </p>
        </div>
        <HeroForm />
      </section>
      <ShowcaseGallery />
    </main>
  );
}
