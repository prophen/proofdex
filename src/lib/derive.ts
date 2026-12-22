import { clamp, hashString } from "@/lib/hash";
import type {
  CardData,
  GitHubProof,
  PostingRhythm,
  Rarity,
  XPost,
  XProfile,
} from "@/lib/types";

const SHIP_WORDS = [
  "ship",
  "shipped",
  "launch",
  "launched",
  "merge",
  "merged",
  "deploy",
  "deployed",
  "release",
  "released",
  "commit",
  "pushed",
  "pr ",
  "changelog",
];

const TALK_WORDS = [
  "soon",
  "thinking",
  "idea",
  "planning",
  "maybe",
  "thread",
  "hot take",
  "someday",
];

const ARCHETYPES: { name: string; words: string[] }[] = [
  { name: "Shipwright", words: ["ship", "launch", "deploy", "release", "merge"] },
  { name: "Lorekeeper", words: ["docs", "guide", "write", "readme", "changelog"] },
  { name: "Pixel Mage", words: ["design", "ui", "pixel", "shader", "css"] },
  { name: "Patch Knight", words: ["fix", "bug", "patch", "hotfix", "retry"] },
  { name: "Mentor", words: ["learn", "teach", "explain", "tip", "how"] },
  { name: "Guildmaster", words: ["community", "feedback", "users", "crew"] },
];

function countHits(text: string, words: string[]): number {
  const haystack = text.toLowerCase();
  return words.reduce((sum, word) => sum + (haystack.includes(word) ? 1 : 0), 0);
}

function originalPosts(posts: XPost[]): XPost[] {
  const originals = posts.filter((post) => !post.isReply && post.text.trim());
  return originals.length > 0 ? originals : posts;
}

export function derivePostingRhythm(posts: XPost[]): PostingRhythm {
  if (posts.length === 0) {
    return {
      postsPerWeek: 0,
      peakHourUtc: "n/a",
      consistency: "Quiet feed",
      sampleSize: 0,
    };
  }

  const times = posts
    .map((post) => Date.parse(post.postedAt))
    .filter((value) => Number.isFinite(value))
    .sort((a, b) => a - b);

  const hours = new Array<number>(24).fill(0);
  for (const time of times) {
    hours[new Date(time).getUTCHours()] += 1;
  }
  const peakHour = hours.indexOf(Math.max(...hours));

  let postsPerWeek = posts.length;
  if (times.length >= 2) {
    const spanDays = Math.max(1, (times[times.length - 1] - times[0]) / 86_400_000);
    postsPerWeek = (posts.length / spanDays) * 7;
  }

  const gaps: number[] = [];
  for (let i = 1; i < times.length; i += 1) {
    gaps.push((times[i] - times[i - 1]) / 86_400_000);
  }
  const avgGap = gaps.length
    ? gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length
    : 7;

  const consistency =
    avgGap <= 1.2 ? "Daily cadence" : avgGap <= 3 ? "Steady weekly rhythm" : "Burst poster";

  return {
    postsPerWeek: Math.round(postsPerWeek * 10) / 10,
    peakHourUtc: `${String(peakHour).padStart(2, "0")}:00 UTC`,
    consistency,
    sampleSize: posts.length,
  };
}

export function deriveTalkToShipScore(
  posts: XPost[],
  github: GitHubProof | null,
): number {
  const texts = originalPosts(posts).map((post) => post.text);
  const ship = texts.reduce((sum, text) => sum + countHits(text, SHIP_WORDS), 0);
  const talk = texts.reduce((sum, text) => sum + countHits(text, TALK_WORDS), 0);
  let score = 42 + ship * 6 - talk * 4;
  if (github) {
    score += Math.min(20, github.recentCommits / 4);
    score += Math.min(12, github.recentPullRequests);
    score += Math.min(8, github.recentRepos.length);
  }
  return Math.round(clamp(score, 8, 99));
}

export function deriveArchetype(posts: XPost[]): string {
  const blob = posts.map((post) => post.text).join(" \n ");
  let best = { name: "Builder", hits: 0 };
  for (const archetype of ARCHETYPES) {
    const hits = countHits(blob, archetype.words);
    if (hits > best.hits) best = { name: archetype.name, hits };
  }
  return best.name;
}

export function deriveRarity(
  profile: XProfile,
  talkToShipScore: number,
  github: GitHubProof | null,
): Rarity {
  const reach = profile.followers;
  if (github && talkToShipScore >= 82 && reach >= 1500) return "Legendary";
  if ((github && talkToShipScore >= 64) || talkToShipScore >= 78) return "Holo";
  if (talkToShipScore >= 50 || reach >= 800) return "Rare";
  return "Common";
}

function clip(text: string, max = 88): string {
  const compact = text.replace(/\s+/g, " ").trim();
  if (compact.length <= max) return compact;
  return `${compact.slice(0, max - 1).trimEnd()}…`;
}

export function deriveSignatureMoves(posts: XPost[]): [string, string] {
  const ranked = [...originalPosts(posts)].sort(
    (a, b) => b.likes + b.retweets * 2 - (a.likes + a.retweets * 2),
  );
  const first = ranked[0]?.text ?? "Posts a crisp build note.";
  const second =
    ranked.find((post) => post.text !== first)?.text ??
    "Turns a rough idea into a public changelog.";
  return [clip(first), clip(second)];
}

export function deriveWeakness(
  posts: XPost[],
  talkToShipScore: number,
  github: GitHubProof | null,
): string {
  const talk = originalPosts(posts).reduce(
    (sum, post) => sum + countHits(post.text, TALK_WORDS),
    0,
  );
  if (!github) return "No public repo trail — the lore is louder than the loot.";
  if (talkToShipScore < 45) return "Announces the quest before packing the bag.";
  if (talk >= 3) return "Can be delayed by a perfectly crafted thread.";
  return "Refactors the tutorial instead of shipping the sequel.";
}

export function deriveFlavorQuote(profile: XProfile, posts: XPost[]): string {
  if (profile.bio.trim()) return clip(profile.bio, 110);
  const quote = originalPosts(posts)[0]?.text;
  return quote ? clip(quote, 110) : "Builds in public, one card at a time.";
}

export function deriveHp(
  profile: XProfile,
  rhythm: PostingRhythm,
  github: GitHubProof | null,
): number {
  const base = 60 + Math.min(40, Math.round(Math.log10(profile.followers + 10) * 12));
  const cadence = Math.min(30, Math.round(rhythm.postsPerWeek * 2));
  const ship = github ? Math.min(40, github.recentCommits) : 0;
  return clamp(base + cadence + ship, 70, 180);
}

export function buildCardData(input: {
  handle: string;
  githubUsername: string | null;
  profile: XProfile;
  posts: XPost[];
  github: GitHubProof | null;
  isMock: boolean;
  cached?: boolean;
  generatedAt?: string;
}): CardData {
  const posts = input.posts;
  const rhythm = derivePostingRhythm(posts);
  const talkToShipScore = deriveTalkToShipScore(posts, input.github);
  const rarity = deriveRarity(input.profile, talkToShipScore, input.github);
  const githubLinked = Boolean(input.githubUsername && input.github);

  return {
    handle: input.handle,
    githubUsername: input.githubUsername,
    displayName: input.profile.displayName || input.handle,
    bio: input.profile.bio,
    avatarUrl: input.profile.avatarUrl,
    followers: input.profile.followers,
    following: input.profile.following,
    tweetCount: input.profile.tweetCount,
    rarity,
    archetype: deriveArchetype(posts),
    hp: deriveHp(input.profile, rhythm, input.github),
    signatureMoves: deriveSignatureMoves(posts),
    fatalWeakness: deriveWeakness(posts, talkToShipScore, input.github),
    flavorQuote: deriveFlavorQuote(input.profile, posts),
    postingRhythm: rhythm,
    talkToShipScore,
    github: input.github,
    verifiedShipper: githubLinked,
    githubLabel: githubLinked
      ? "Verified Shipper"
      : "X-only — GitHub not linked",
    isMock: input.isMock,
    cached: Boolean(input.cached),
    generatedAt: input.generatedAt ?? "2026-12-01T12:00:00.000Z",
  };
}

export function rarityTone(rarity: Rarity): string {
  switch (rarity) {
    case "Legendary":
      return "#f5c451";
    case "Holo":
      return "#7dd3fc";
    case "Rare":
      return "#c4b5fd";
    default:
      return "#d6d3d1";
  }
}

export function cardSeed(handle: string): number {
  return hashString(handle);
}
