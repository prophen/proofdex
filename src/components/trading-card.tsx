"use client";

import { PointerEvent, useRef, useState } from "react";
import type { CardData, CardMode } from "@/lib/types";

type Tilt = { x: number; y: number };

export function TradingCard({
  card,
  mode,
}: {
  card: CardData;
  mode: CardMode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState<Tilt>({ x: 0, y: 0 });
  const [glare, setGlare] = useState({ x: 50, y: 50 });

  function updateTilt(clientX: number, clientY: number) {
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const px = (clientX - rect.left) / rect.width;
    const py = (clientY - rect.top) / rect.height;
    setTilt({ x: (0.5 - py) * 16, y: (px - 0.5) * 18 });
    setGlare({ x: px * 100, y: py * 100 });
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    updateTilt(event.clientX, event.clientY);
  }

  function resetTilt() {
    setTilt({ x: 0, y: 0 });
    setGlare({ x: 50, y: 50 });
  }

  return (
    <div className="mx-auto w-full [overflow-wrap:anywhere] [perspective:1200px]">
      <div
        ref={ref}
        onPointerMove={onPointerMove}
        onPointerLeave={resetTilt}
        className="relative mx-auto w-[min(100%,380px)] origin-center transition-transform duration-150 ease-out"
        style={{
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        }}
      >
        {mode === "retro" ? (
          <RetroFace card={card} glare={glare} />
        ) : (
          <ProofFace card={card} />
        )}
      </div>
    </div>
  );
}

function RetroFace({
  card,
  glare,
}: {
  card: CardData;
  glare: { x: number; y: number };
}) {
  return (
    <article className="relative overflow-hidden rounded-[28px] border border-amber-200/40 bg-[#16110c] p-4 text-stone-50 shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
      <div
        className="pointer-events-none absolute inset-0 opacity-70 mix-blend-color-dodge"
        style={{
          background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.55), transparent 28%), linear-gradient(115deg, transparent 20%, rgba(125,211,252,0.28), rgba(251,191,36,0.28), rgba(244,114,182,0.22), transparent 80%)`,
        }}
      />
      <header className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.28em] text-amber-200">ProofDex</p>
          <h2 className="font-serif text-2xl leading-tight">{card.displayName}</h2>
          <p className="text-sm text-stone-400">@{card.handle}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xs uppercase tracking-[0.2em] text-amber-200">{card.rarity}</p>
          <p className="font-serif text-xl">HP {card.hp}</p>
        </div>
      </header>

      <div className="relative mt-4 overflow-hidden rounded-2xl border border-white/10 bg-black/30">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={card.avatarUrl}
          alt=""
          className="h-48 w-full object-cover"
          crossOrigin="anonymous"
        />
        <div className="absolute bottom-2 left-2 rounded-full bg-black/60 px-3 py-1 text-xs uppercase tracking-[0.18em] text-amber-100">
          {card.archetype}
        </div>
      </div>

      <ul className="relative mt-4 space-y-2 text-sm">
        {card.signatureMoves.map((move) => (
          <li key={move} className="rounded-xl bg-white/5 px-3 py-2">
            <span className="mr-2 text-amber-200">✦</span>
            {move}
          </li>
        ))}
      </ul>

      <p className="relative mt-3 text-sm text-rose-200">
        Weakness: {card.fatalWeakness}
      </p>
      <p className="relative mt-3 border-t border-white/10 pt-3 font-serif text-sm italic text-stone-300">
        “{card.flavorQuote}”
      </p>
      <p className="relative mt-3 text-[11px] uppercase tracking-[0.16em] text-amber-100/80">
        {card.githubLabel}
      </p>
    </article>
  );
}

function ProofFace({ card }: { card: CardData }) {
  return (
    <article className="rounded-[28px] border border-stone-200 bg-[#f8f5ef] p-5 text-stone-900 shadow-[0_24px_60px_rgba(0,0,0,0.28)]">
      <header className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={card.avatarUrl}
          alt=""
          className="h-14 w-14 rounded-2xl object-cover"
          crossOrigin="anonymous"
        />
        <div>
          <p className="text-[10px] uppercase tracking-[0.24em] text-stone-500">Proof of work</p>
          <h2 className="text-xl font-semibold">{card.displayName}</h2>
          <p className="text-sm text-stone-500">@{card.handle}</p>
        </div>
      </header>

      <div className="mt-4 flex items-center justify-between rounded-2xl bg-white px-3 py-2 text-sm">
        <span>Talk-to-Ship</span>
        <strong>{card.talkToShipScore}/99</strong>
      </div>

      <p
        className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] ${
          card.verifiedShipper
            ? "bg-emerald-100 text-emerald-800"
            : "bg-stone-200 text-stone-600"
        }`}
      >
        {card.githubLabel}
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-xl bg-white p-3">
          <dt className="text-stone-500">Rhythm</dt>
          <dd className="font-medium">{card.postingRhythm.consistency}</dd>
        </div>
        <div className="rounded-xl bg-white p-3">
          <dt className="text-stone-500">Posts / week</dt>
          <dd className="font-medium">{card.postingRhythm.postsPerWeek ?? "Unknown"}</dd>
        </div>
      </dl>

      {card.github ? (
        <div className="mt-4">
          <p className="text-xs uppercase tracking-[0.18em] text-stone-500">
            GitHub @{card.github.username}
          </p>
          <p className="mt-1 text-sm text-stone-600">
            {card.github.recentCommits} recent commits · {card.github.recentPullRequests} PR events ·{" "}
            {card.github.totalPullRequests} PRs authored
          </p>
          <ul className="mt-3 space-y-2">
            {card.github.recentRepos.slice(0, 3).map((repo) => (
              <li key={repo.fullName} className="rounded-xl bg-white px-3 py-2 text-sm">
                <p className="font-medium">{repo.name}</p>
                <p className="text-stone-500">
                  {repo.language || "Code"} · {repo.stars} stars
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="mt-4 text-sm text-stone-600">
          Link a GitHub username to stamp shipped repos, commits, and pull requests on this card.
        </p>
      )}
    </article>
  );
}
