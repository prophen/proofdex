// node --test derive.test.mjs (Node 22.18+)
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

// Resolve the app alias when running outside Next.js.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/lib/")) {
      return next(new URL(`./src/${specifier.slice(2)}.ts`, import.meta.url).href, context);
    }
    return next(specifier, context);
  },
});
const { buildCardData, deriveTalkToShipScore } = await import("./src/lib/derive.ts");
const { creatureFor } = await import("./src/lib/creatures.ts");
const { getMockBundle, GALLERY_HANDLES } = await import("./src/lib/mock.ts");
hooks.deregister();

function example(handle, githubUsername, dates) {
  const bundle = getMockBundle(handle, githubUsername);
  const posts = dates
    ? dates.map((postedAt, i) => ({ ...bundle.posts[i], postedAt }))
    : bundle.posts;
  return buildCardData({ ...bundle, handle, githubUsername, posts, isMock: true });
}

test("a changelog opinion is talk, not a shipment", () => {
  const score = (text) => deriveTalkToShipScore([{ text, isReply: false }], null);
  assert.equal(score("Hot take: a changelog is a love letter."), 36);
  assert.equal(score("Changelog."), 42);
  assert.equal(score("Published a changelog."), 51);
  assert.equal(score("Shipped and published a changelog."), 51);
});

test("fictional showcase scores and rarity", () => {
  for (const [handle, github, score, rarity] of [
    ["pixel_builder", "pixel_builder", 81, "Holo"],
    ["ship_daily", "ship_daily", 99, "Legendary"],
    ["docs_wizard", null, 62, "Rare"],
  ]) {
    const card = example(handle, github);
    assert.equal(card.talkToShipScore, score);
    assert.equal(card.rarity, rarity);
  }
});

const start = "2026-01-01T12:00:00Z";
const end = "2026-01-08T12:00:00Z";

test("only dated posts count toward the weekly rate", () => {
  const card = example("docs_wizard", null, [end, start, ""]);
  assert.equal(card.postingRhythm.sampleSize, 2);
  assert.equal(card.postingRhythm.postsPerWeek, 2);
  assert.equal(card.hp, 104);
});

test("insufficient dates give no rate or cadence bonus but preserve content", () => {
  const reference = example("docs_wizard", null, [start, end, ""]);
  for (const dates of [["", "invalid", ""], [start, "", ""], [start, start, ""]]) {
    const card = example("docs_wizard", null, dates);
    assert.equal(card.postingRhythm.postsPerWeek, null);
    assert.equal(card.postingRhythm.consistency, "Not enough dates");
    assert.equal(card.postingRhythm.peakHourUtc, "n/a");
    assert.equal(card.hp, 100);
    assert.equal(card.talkToShipScore, reference.talkToShipScore);
    assert.deepEqual(card.signatureMoves, reference.signatureMoves);
    assert.equal(card.archetype, reference.archetype);
  }
  assert.equal(example("docs_wizard", null, []).postingRhythm.postsPerWeek, null);
});

test("the gallery derives all seven creatures independently of linking", () => {
  const creatures = ["Slipfin", "Quillume", "Prismoth", "Rivetusk", "Lumoss", "Coronet", "Brickback"];
  for (const linked of [true, false]) {
    const cards = GALLERY_HANDLES.map(handle => example(handle, linked ? handle : null));
    assert.deepEqual(cards.map(card => creatureFor(card.archetype)), creatures);
    for (const card of cards) {
      assert.ok(card.featuredPost);
      assert.equal(Boolean(card.github), linked);
      assert.equal(Boolean(card.githubLabel), linked);
    }
  }
});
