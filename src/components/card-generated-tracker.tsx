"use client";

import { useEffect } from "react";
import { captureEvent } from "@/components/posthog-provider";
import type { CardData } from "@/lib/types";

export function CardGeneratedTracker({ card }: { card: CardData }) {
  useEffect(() => {
    captureEvent("card_generated", {
      has_github: Boolean(card.githubUsername),
      cached: card.cached,
      is_mock: card.isMock,
    });
  }, [card]);

  return null;
}
