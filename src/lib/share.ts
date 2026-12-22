import type { CardData } from "@/lib/types";

export function cardPath(card: CardData): string {
  const query = card.githubUsername ? `?gh=${encodeURIComponent(card.githubUsername)}` : "";
  return `/card/${encodeURIComponent(card.handle)}${query}`;
}

export function linkedInBlurb(card: CardData, url: string): string {
  const github = card.github
    ? ` GitHub @${card.github.username}: ${card.github.recentRepos
        .slice(0, 3)
        .map((repo) => repo.name)
        .join(", ")}.`
    : " GitHub not linked.";
  return `${card.displayName} (@${card.handle}) — ${card.archetype}. Talk-to-Ship ${card.talkToShipScore}/99. ${card.postingRhythm.consistency}.${github} ${url}`;
}

export function xShareText(card: CardData): string {
  return `I minted a ProofDex card for @${card.handle} — ${card.rarity} ${card.archetype}.`;
}
