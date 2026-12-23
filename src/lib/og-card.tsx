import { rarityTone } from "@/lib/derive";
import type { CardData } from "@/lib/types";

export function OgCardImage({ card }: { card: CardData }) {
  const tone = rarityTone(card.rarity);
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "linear-gradient(135deg, #09090b 0%, #1c1917 55%, #111827 100%)",
        color: "#fafaf9",
        padding: 48,
        fontFamily: "Georgia, serif",
      }}
    >
      <div
        style={{
          display: "flex",
          width: "100%",
          border: `3px solid ${tone}`,
          borderRadius: 28,
          padding: 36,
          background: "rgba(12,10,9,0.72)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", fontSize: 22, letterSpacing: 4, color: tone }}>
              PROOFDEX
            </div>
            <div
              style={{
                display: "flex",
                border: `1px solid ${tone}`,
                borderRadius: 999,
                padding: "6px 14px",
                fontSize: 20,
                color: tone,
              }}
            >
              {card.rarity}
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 54, lineHeight: 1.1 }}>{card.displayName}</div>
          <div style={{ display: "flex", fontSize: 26, color: "#d6d3d1" }}>@{card.handle}</div>
          <div style={{ display: "flex", fontSize: 24, color: "#a8a29e" }}>
            {card.archetype} · HP {card.hp} · Talk-to-Ship {card.talkToShipScore}
          </div>
          <div style={{ display: "flex", fontSize: 22, color: "#e7e5e4", marginTop: 8 }}>
            {card.flavorQuote}
          </div>
          <div style={{ display: "flex", marginTop: "auto", fontSize: 20, color: tone }}>
            {card.github ? card.githubLabel : card.postingRhythm.consistency}
            {card.isMock ? "  ·  Demo Data" : ""}
          </div>
        </div>
      </div>
    </div>
  );
}
