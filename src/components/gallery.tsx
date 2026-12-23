"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { cardPath } from "@/lib/share";
import type { CardData } from "@/lib/types";
import { TradingCard } from "./trading-card";
import { CardExperience } from "./card-experience";

export function Gallery({ cards }: { cards: CardData[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const previousButton = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const current = index == null ? null : cards[index];

  function step(delta: number) {
    setIndex(i => ((i ?? 0) + delta + cards.length) % cards.length);
    dialog.current?.scrollTo(0, 0);
  }

  return (
    <section className="mt-10">
      <h2 className="text-3xl font-bold tracking-tight">Meet the seven</h2>
      <p className="mt-1 mb-6 text-indigo-200">Open a card to explore a fictional profile.</p>
      <div className="grid items-start gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {cards.map((card, i) => (
          <TradingCard key={card.handle} card={card} mode="retro" thumbnail>
            <button
              type="button"
              className="absolute inset-0 rounded-3xl"
              aria-label={`Enlarge ${card.displayName}, ${card.archetype}`}
              aria-haspopup="dialog"
              onClick={() => {
                setIndex(i);
                dialog.current?.showModal();
              }}
            />
          </TradingCard>
        ))}
      </div>
      <dialog
        ref={dialog}
        aria-label="Fictional profiles"
        onClose={() => setIndex(null)}
        onKeyDown={e => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          const forward = e.key === "ArrowRight";
          if (e.target instanceof Element && e.target.closest("[data-card-controls]")) {
            (forward ? nextButton : previousButton).current?.focus();
          }
          step(forward ? 1 : -1);
        }}
      >
        <div className="sticky top-0 z-10 mb-4 flex flex-wrap justify-between gap-1 rounded-full bg-[#12102d]">
          <button ref={previousButton} className="action-btn" onClick={() => step(-1)}>Previous</button>
          <button ref={nextButton} className="action-btn" onClick={() => step(1)}>Next</button>
          <button className="action-btn" onClick={() => dialog.current?.close()}>Close</button>
        </div>
        {current && (
          <>
            <div data-card-controls>
              <CardExperience key={current.handle} card={current} />
            </div>
            <Link className="block py-5 text-center underline" href={cardPath(current)}>
              Open @{current.handle}’s card
            </Link>
          </>
        )}
      </dialog>
    </section>
  );
}
