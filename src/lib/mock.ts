import { hashString, svgAvatarDataUri } from "@/lib/hash";
import type { GitHubProof, XPost, XProfile } from "@/lib/types";

type MockBundle = {
  profile: XProfile;
  posts: XPost[];
  github: GitHubProof | null;
};

const MOCK_NOW = Date.parse("2026-12-01T12:00:00.000Z");

function example(
  username: string, displayName: string, quote: string, note: string,
  weekly: number, commits: number, total: number, names: string[],
): MockBundle {
  const posts = postsFrom([quote, note]);
  posts[1].postedAt = new Date(MOCK_NOW - 14 * 86_400_000 / weekly).toISOString();
  const repos = names.map((name) => repo(username, name, "Demo project", 12, "TypeScript"));
  return {
    profile: {
      username, displayName, bio: note, avatarUrl: svgAvatarDataUri(username, hashString(username)),
      followers: 3200, following: 180, tweetCount: 480, location: "", website: "", verified: false,
    },
    posts,
    github: total ? { ...githubProof(username, displayName, repos, commits, 3, 6), publicRepos: total } : null,
  };
}

const SHOWCASE: Record<string, MockBundle> = {
  pixel_builder: {
    profile: {
      username: "pixel_builder",
      displayName: "Pixel Builder",
      bio: "Shipping tiny UI toys and writing notes about the messy middle.",
      avatarUrl: svgAvatarDataUri("pixel_builder", 11),
      followers: 1840,
      following: 312,
      tweetCount: 4201,
      location: "Night shift studio",
      website: "https://pixel.example",
      verified: false,
    },
    posts: postsFrom([
      "Thread soon on why I keep cards under 400px wide.",
      "Shipped a 3D tilt card prototype before breakfast. The foil shader is finally behaving.",
      "Merged the empty-state rewrite. Tiny copy, huge difference.",
      "Hot take: a changelog is a love letter to future you.",
      "Launched the public demo. Broke two buttons, fixed both, wrote it down.",
      "Sketching the rarity borders tonight. Legendary should feel earned.",
      "Pushed the navigation shortcuts. Power users noticed in 4 minutes.",
      "Released v0.4 of the sprite pack. 18 new faces, zero meetings.",
    ]),
    github: githubProof("pixel_builder", "Pixel Builder", [
      repo("pixel_builder", "foil-kit", "Holographic card shaders and tilt helpers", 128, "TypeScript"),
      repo("pixel_builder", "sprite-pack", "Tiny avatar sprites for demo UIs", 64, "JavaScript"),
      repo("pixel_builder", "night-notes", "Build logs from late studio sessions", 22, "MDX"),
    ], 41, 9, 27),
  },
  mira_reads: example("mira_reads", "Mira Reed",
    "I turned a year of field notes into a pocket guide. Start with the index.",
    "The glossary doubles as a map.", 5.2, 15, 4, ["field-guide", "ink-map", "lore-log"]),
  kit_in_color: example("kit_in_color", "Kit Bloom",
    "My entire night sky fits in a 16-pixel loop. The last frame is a wink.",
    "I draw sprites at midnight.", 8.4, 18, 5, ["tiny-sky", "hue-wheel", "star-loop"]),
  remy_fixes: example("remy_fixes", "Remy Bolt",
    "Found the stray tap that closed the menu. The fix was one line.",
    "Every bug gets a regression test.", 6.3, 42, 9, ["tap-test", "patch-kit", "menu-lab"]),
  ari_explains: example("ari_explains", "Ari Moss",
    "Today we drew a paper map of our first app. Every screen, every turn. Then we built just the first step.",
    "I teach with pencils and paper.", 4.9, 0, 0, []),
  jo_gathers: example("jo_gathers", "Jo Vale",
    "Seven artists, one shared palette. Come see what we made together.",
    "Community art nights every Friday.", 9.6, 26, 6, ["palette-jam", "crew-kit", "host-log"]),
  theo_makes: example("theo_makes", "Theo Brick",
    "The tiny city has a train station now. Next up: a working clock.",
    "One block at a time.", 5.6, 29, 8, ["block-city", "rail-kit", "tick-tock"]),
  ship_daily: {
    profile: {
      username: "ship_daily",
      displayName: "Ship Daily",
      bio: "One public ship every day. Talking is cheap; the commit graph is not.",
      avatarUrl: svgAvatarDataUri("ship_daily", 29),
      followers: 9320,
      following: 188,
      tweetCount: 6104,
      location: "UTC",
      website: "https://ship.example",
      verified: true,
    },
    posts: postsFrom([
      "Day 214: shipped the retry queue. Users never saw the outage.",
      "Merged 3 PRs before standup. The small ones count.",
      "Deployed the billing webhook fix. Receipts now match the ledger.",
      "Launched the public status page. Fewer DMs already.",
      "Commit streak intact. Wrote the postmortem in the same sitting.",
      "Released the CLI with dry-run as the default. Safer ships.",
      "Today I almost posted a thread instead of a patch. Chose the patch.",
      "Shipped dark mode because someone asked twice. Fair.",
    ]),
    github: githubProof("ship_daily", "Ship Daily", [
      repo("ship_daily", "daily-ship", "Public log of one shipped change per day", 890, "TypeScript"),
      repo("ship_daily", "retry-queue", "Tiny durable retry helper", 210, "Go"),
      repo("ship_daily", "status-page", "Static status page generator", 143, "TypeScript"),
    ], 96, 24, 118),
  },
  docs_wizard: {
    profile: {
      username: "docs_wizard",
      displayName: "Docs Wizard",
      bio: "Turns tribal knowledge into pages people actually finish reading.",
      avatarUrl: svgAvatarDataUri("docs_wizard", 47),
      followers: 2760,
      following: 401,
      tweetCount: 1988,
      location: "Library hours",
      website: "https://docs.example",
      verified: false,
    },
    posts: postsFrom([
      "Rewrote the getting-started guide. Time-to-first-success dropped by half.",
      "Shipped copy that tells you what failed and what to try next.",
      "Docs PR merged: every error now has a recovery step.",
      "I will die on this hill: examples beat adjectives.",
      "Published the API cookbook. 12 recipes, all copy-pasteable.",
      "Thinking about a glossary, but first I need to ship the search synonyms.",
      "Released the style guide. No more mystery acronyms.",
      "Launched docs versioning so old links keep working.",
    ]),
    github: githubProof("docs_wizard", "Docs Wizard", [
      repo("docs_wizard", "cookbook", "Copy-paste recipes for a fictional public API", 304, "MDX"),
      repo("docs_wizard", "style-guide", "Docs voice, tone, and recovery-step patterns", 97, "Markdown"),
      repo("docs_wizard", "synonym-search", "Tiny docs search synonym map", 41, "TypeScript"),
    ], 33, 14, 52),
  },
};

function postsFrom(texts: string[]): XPost[] {
  return texts.map((text, index) => ({
    id: `mock-${index + 1}`,
    text,
    postedAt: new Date(MOCK_NOW - index * 1000 * 60 * 60 * 18).toISOString(),
    likes: 40 + index * 7,
    retweets: 6 + index,
    replies: 3 + (index % 4),
    views: 800 + index * 90,
    isReply: false,
  }));
}

function repo(
  owner: string,
  name: string,
  description: string,
  stars: number,
  language: string,
) {
  return {
    name,
    fullName: `${owner}/${name}`,
    description,
    url: `https://github.com/${owner}/${name}`,
    stars,
    language,
    updatedAt: "2026-12-01T12:00:00.000Z",
  };
}

function githubProof(
  username: string,
  displayName: string,
  recentRepos: GitHubProof["recentRepos"],
  recentCommits: number,
  recentPullRequests: number,
  totalPullRequests: number,
): GitHubProof {
  return {
    username,
    displayName,
    avatarUrl: svgAvatarDataUri(username, hashString(username)),
    bio: `${displayName} ships in public.`,
    publicRepos: recentRepos.length + 4,
    followers: 120 + recentRepos.length * 30,
    recentRepos,
    recentCommits,
    recentPullRequests,
    totalPullRequests,
  };
}

const ARCHETYPE_POSTS = [
  "Shipped a tiny fix and wrote the note while it was still warm.",
  "Merged the boring refactor. Future me said thanks.",
  "Launched the demo link. Feedback welcome, patches even more welcome.",
  "Thinking out loud: the empty state is the product.",
  "Released a changelog with screenshots. People actually read it.",
  "Pushed the docs update before the feature tweet. Novel, I know.",
];

export function getMockBundle(
  handle: string,
  githubUsername: string | null,
): MockBundle {
  const curated = SHOWCASE[handle];
  if (curated) {
    return {
      ...curated,
      github: githubUsername
        ? curated.github &&
          curated.github.username.toLowerCase() === githubUsername.toLowerCase()
          ? curated.github
          : githubProof(githubUsername, githubUsername, [
              repo(githubUsername, "weekend-kit", "A fictional weekend project", 12, "TypeScript"),
            ], 8, 3, 6)
        : null,
    };
  }

  const seed = hashString(handle);
  const profile: XProfile = {
    username: handle,
    displayName: handle
      .split("_")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" "),
    bio: "Fictional demo builder used when live data is unavailable.",
    avatarUrl: svgAvatarDataUri(handle, seed),
    followers: 200 + (seed % 4000),
    following: 80 + (seed % 300),
    tweetCount: 400 + (seed % 5000),
    location: "Demoverse",
    website: "",
    verified: seed % 5 === 0,
  };

  const posts = postsFrom(
    ARCHETYPE_POSTS.map((text, index) => `${text} (${handle} note ${index + 1})`),
  );

  const github = githubUsername
    ? githubProof(
        githubUsername,
        githubUsername,
        [
          repo(githubUsername, "demo-app", "Fictional demo application", 18 + (seed % 40), "TypeScript"),
          repo(githubUsername, "notes", "Fictional build notes", 6 + (seed % 12), "Markdown"),
        ],
        10 + (seed % 30),
        3 + (seed % 8),
        9 + (seed % 20),
      )
    : null;

  return { profile, posts, github };
}

export const SHOWCASE_HANDLES = Object.keys(SHOWCASE);

export const GALLERY_HANDLES = [
  "pixel_builder", "mira_reads", "kit_in_color", "remy_fixes",
  "ari_explains", "jo_gathers", "theo_makes",
];
