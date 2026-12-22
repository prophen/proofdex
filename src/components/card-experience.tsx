"use client";

import { toPng } from "html-to-image";
import { useMemo, useRef, useState } from "react";
import { captureEvent } from "@/components/posthog-provider";
import { TradingCard } from "@/components/trading-card";
import { cardPath, linkedInBlurb, xShareText } from "@/lib/share";
import type { CardData, CardMode, ShareChannel } from "@/lib/types";

async function recordClientEvent(
  eventType: "card_mode_switched" | "card_downloaded" | "share_clicked",
  card: CardData,
) {
  try {
    await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_type: eventType,
        handle: card.handle,
        has_github: Boolean(card.githubUsername),
        is_mock: card.isMock,
      }),
    });
  } catch {
    // Analytics should never block the card UI.
  }
}

export function CardExperience({ card }: { card: CardData }) {
  const [mode, setMode] = useState<CardMode>("retro");
  const [status, setStatus] = useState("");
  const cardRef = useRef<HTMLDivElement>(null);
  const path = useMemo(() => cardPath(card), [card]);

  function absoluteUrl() {
    return `${window.location.origin}${path}`;
  }

  async function switchMode(next: CardMode) {
    setMode(next);
    captureEvent("card_mode_switched", { mode: next });
    await recordClientEvent("card_mode_switched", card);
  }

  async function downloadPng() {
    if (!cardRef.current) return;
    const dataUrl = await toPng(cardRef.current, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: "#09090b",
    });
    const link = document.createElement("a");
    link.download = `proofdex-${card.handle}.png`;
    link.href = dataUrl;
    link.click();
    captureEvent("card_downloaded", { mode });
    await recordClientEvent("card_downloaded", card);
    setStatus("PNG downloaded.");
  }

  async function copyLink() {
    await navigator.clipboard.writeText(absoluteUrl());
    captureEvent("share_clicked", { channel: "copy_link" });
    await recordClientEvent("share_clicked", card);
    setStatus("Link copied.");
  }

  async function copyLinkedIn() {
    await navigator.clipboard.writeText(linkedInBlurb(card, absoluteUrl()));
    captureEvent("share_clicked", { channel: "linkedin" });
    await recordClientEvent("share_clicked", card);
    setStatus("LinkedIn blurb copied.");
  }

  function shareX() {
    const channel: ShareChannel = "x";
    captureEvent("share_clicked", { channel });
    void recordClientEvent("share_clicked", card);
    const intent = new URL("https://twitter.com/intent/tweet");
    intent.searchParams.set("text", xShareText(card));
    intent.searchParams.set("url", absoluteUrl());
    window.open(intent.toString(), "_blank", "noopener,noreferrer");
  }

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          aria-pressed={mode === "retro"}
          onClick={() => void switchMode("retro")}
          className={`rounded-full px-4 py-2 text-sm ${
            mode === "retro" ? "bg-amber-300 text-stone-950" : "bg-white/10 text-stone-200"
          }`}
        >
          Retro Holographic
        </button>
        <button
          type="button"
          aria-pressed={mode === "proof_of_work"}
          onClick={() => void switchMode("proof_of_work")}
          className={`rounded-full px-4 py-2 text-sm ${
            mode === "proof_of_work" ? "bg-stone-100 text-stone-950" : "bg-white/10 text-stone-200"
          }`}
        >
          Proof of Work
        </button>
      </div>

      <div
        ref={cardRef}
        className="flex w-full max-w-[412px] flex-col items-center gap-3 rounded-[32px] bg-[#09090b] p-4"
      >
        {card.isMock ? (
          <span className="rounded-full border border-amber-200/50 bg-stone-950 px-3 py-1 text-xs uppercase tracking-[0.18em] text-amber-100">
            Demo Data
          </span>
        ) : null}
        <TradingCard card={card} mode={mode} />
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => void downloadPng()} className="action-btn">
          Download PNG
        </button>
        <button type="button" onClick={() => void copyLink()} className="action-btn">
          Copy Link
        </button>
        <button type="button" onClick={shareX} className="action-btn">
          Share to X
        </button>
        <button type="button" onClick={() => void copyLinkedIn()} className="action-btn">
          Copy LinkedIn blurb
        </button>
      </div>
      {status ? <p className="text-sm text-stone-400">{status}</p> : null}
    </div>
  );
}
