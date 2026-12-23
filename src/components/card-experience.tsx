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
  const [playing, setPlaying] = useState(false);
  const [light, setLight] = useState(-60);
  const [status, setStatus] = useState("");
  const cardRef = useRef<HTMLDivElement>(null);
  const path = useMemo(() => cardPath(card), [card]);

  function absoluteUrl() {
    return `${window.location.origin}${path}`;
  }

  async function switchMode(next: CardMode) {
    setPlaying(false);
    setLight(-60);
    setMode(next);
    captureEvent("card_mode_switched", { mode: next });
    await recordClientEvent("card_mode_switched", card);
  }

  async function downloadPng() {
    if (!cardRef.current) return;
    const dataUrl = await toPng(cardRef.current, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: "#12102d",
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
    <div className="flex w-full flex-col items-center gap-4">
      <div
        ref={cardRef}
        className={`flex w-full flex-col items-center gap-4 pb-2 ${playing ? "playing" : ""}`}
        style={{ "--light": light + "%" } as React.CSSProperties}
        onAnimationEnd={() => setPlaying(false)}
      >
        <TradingCard key={mode} card={card} mode={mode} />
        {card.isMock && <span className="text-sm font-bold text-indigo-200">Demo Data</span>}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <button className="action-btn" aria-pressed={mode === "retro"} onClick={() => void switchMode("retro")}>
          Holographic
        </button>
        <button className="action-btn" aria-pressed={mode === "proof_of_work"} onClick={() => void switchMode("proof_of_work")}>
          Proof of Work
        </button>
        {mode === "retro" && (
          <>
            <button className="action-btn play" onClick={() => setPlaying(!playing)}>
              {playing ? "Stop foil" : "Play foil"}
            </button>
            <button className="action-btn shift" onClick={() => setLight(light >= 80 ? -60 : light < 0 ? 20 : light + 30)}>
              Shift foil
            </button>
          </>
        )}
      </div>
      <details className="w-full rounded-2xl bg-[#25204f] p-4">
        <summary className="cursor-pointer font-bold">{card.rarity} · Card stats</summary>
        <div className="mt-3 space-y-2 wrap-anywhere">
          <b>Signature moves</b>
          {card.signatureMoves.map((move, i) => <p key={i}>{move}</p>)}
          {card.github && <p><b>Weakness:</b> {card.fatalWeakness}</p>}
          <p>“{card.flavorQuote}”</p>
        </div>
      </details>

      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => void downloadPng()} className="action-btn primary">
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
      {status ? <p role="status">{status}</p> : null}
    </div>
  );
}
