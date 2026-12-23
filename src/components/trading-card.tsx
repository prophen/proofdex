"use client";

import Image from "next/image";
import type { PointerEvent } from "react";
import { creatureFor } from "@/lib/creatures";
import type { CardData, CardMode } from "@/lib/types";

function reflect(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const el = event.currentTarget;
  const box = el.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width;
  const y = (event.clientY - box.top) / box.height;
  el.style.setProperty("--light", x * 100 + "%");
  el.style.setProperty("--tilt", `perspective(950px) rotateX(${(0.5 - y) * 9}deg) rotateY(${(x - 0.5) * 11}deg)`);
}

function reset(event: PointerEvent<HTMLDivElement>) {
  event.currentTarget.style.removeProperty("--light");
  event.currentTarget.style.removeProperty("--tilt");
}

type TradingCardProps = {
  card: CardData;
  mode: CardMode;
  thumbnail?: boolean;
  children?: React.ReactNode;
};

export function TradingCard({ card, mode, thumbnail = false, children }: TradingCardProps) {
  const creature = creatureFor(card.archetype);
  const proof = mode === "proof_of_work";
  const github = card.githubUsername && card.github;
  const weekly = card.postingRhythm.postsPerWeek;
  return (
    <div className="peek" onPointerMove={proof ? undefined : reflect} onPointerLeave={reset} onPointerCancel={reset}>
      <article className="rim" aria-label={card.displayName}>
        <div className="face">
          <header>
            <div className="row"><h2>{card.displayName}</h2><b>HP {card.hp}</b></div>
            <div className="row handle">
              <span>@{card.handle}</span>
              <Image src="/peek/Peek-card.svg" width={112} height={19} alt="" unoptimized />
            </div>
          </header>
          {!proof && (
            <div className="art">
              <Image
                src={`/peek/illustrations/${creature}.png`}
                fill
                alt=""
                sizes={thumbnail ? "(min-width: 1280px) 22vw, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw" : undefined}
                unoptimized={!thumbnail}
                loading={thumbnail ? "lazy" : "eager"}
              />
              <div className="foil" style={{ maskImage: `url(/peek/foil-masks/${creature}.webp)` }} />
            </div>
          )}
          <div className="row title"><strong>{creature}</strong><b>{card.archetype}</b></div>
          <section>
            <div className="row">
              <b>From X</b>
              <span>{weekly == null ? "Cadence unknown" : `${weekly} ${weekly === 1 ? "post" : "posts"} a week`}</span>
            </div>
            {card.featuredPost ? <blockquote>“{card.featuredPost}”</blockquote> : <p>{card.bio}</p>}
            {proof && (
              <>
                <p>{card.postingRhythm.consistency} · {card.followers.toLocaleString("en-US")} followers</p>
                <p><b>Talk-to-Ship</b> {card.talkToShipScore}/99</p>
              </>
            )}
          </section>
          {github && (
            <footer>
              <div className="row">
                <b>GitHub</b>
                <span>{github.publicRepos} public {github.publicRepos === 1 ? "repo" : "repos"}</span>
              </div>
              {proof && <p>@{github.username} · {card.githubLabel}</p>}
              <p>{github.recentRepos.slice(0, 3).map(repo => repo.name).join(", ")}</p>
              {proof && <p>{github.recentCommits} recent commits · {github.recentPullRequests} PR events · {github.totalPullRequests} PRs authored</p>}
            </footer>
          )}
        </div>
      </article>
      {children}
    </div>
  );
}
