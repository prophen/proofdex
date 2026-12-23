export type Rarity = "Common" | "Rare" | "Holo" | "Legendary";
export type CardMode = "retro" | "proof_of_work";
export type ShareChannel = "x" | "linkedin" | "copy_link";

export type XProfile = {
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  followers: number;
  following: number;
  tweetCount: number;
  location: string;
  website: string;
  verified: boolean;
};

export type XPost = {
  id: string;
  text: string;
  postedAt: string;
  likes: number;
  retweets: number;
  replies: number;
  views: number;
  isReply: boolean;
};

export type GitHubRepo = {
  name: string;
  fullName: string;
  description: string;
  url: string;
  stars: number;
  language: string;
  updatedAt: string;
};

export type GitHubProof = {
  username: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
  publicRepos: number;
  followers: number;
  recentRepos: GitHubRepo[];
  recentCommits: number;
  recentPullRequests: number;
  totalPullRequests: number;
};

export type PostingRhythm = {
  postsPerWeek: number | null;
  peakHourUtc: string;
  consistency: string;
  sampleSize: number;
};

export type CardData = {
  handle: string;
  githubUsername: string | null;
  displayName: string;
  bio: string;
  avatarUrl: string;
  followers: number;
  following: number;
  tweetCount: number;
  rarity: Rarity;
  archetype: string;
  hp: number;
  signatureMoves: [string, string];
  fatalWeakness: string;
  featuredPost?: string;
  flavorQuote: string;
  postingRhythm: PostingRhythm;
  talkToShipScore: number;
  github: GitHubProof | null;
  verifiedShipper: boolean;
  githubLabel: string;
  isMock: boolean;
  cached: boolean;
  generatedAt: string;
};

export type CardEventType =
  | "card_generated"
  | "card_mode_switched"
  | "card_downloaded"
  | "share_clicked";
