# ProofDex

ProofDex turns an **X handle** and an optional **GitHub username** into a shareable trading card with two views of the same dataset:

1. **Retro Holographic Card Mode** — 3D tilt, foil shimmer, rarity, archetype, HP, signature moves, weakness, and flavor quote.
2. **Proof-of-Work Mode** — posting rhythm, Talk-to-Ship score, shipped repos, and a **Verified Shipper** stamp when GitHub is linked. If GitHub is omitted, the card is labeled **X-only — GitHub not linked**.

Built for the Mindcase Break the Feed hackathon.

## Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Try the fictional showcase handles `@pixel_builder`, `@ship_daily`, and `@docs_wizard`.

Useful scripts:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Demo / mock mode vs live Mindcase mode

Mock mode is the default when `MINDCASE_API_KEY` is unset, or when `USE_MOCK_DATA=true`. The whole app works immediately: cards are deterministic, flagged `isMock: true`, and the UI shows a **Demo Data** badge.

Live mode starts when `MINDCASE_API_KEY` is set and `USE_MOCK_DATA` is not `true`. ProofDex then calls Mindcase and, if a GitHub username is provided, GitHub's public REST API.

If a live fetch fails, ProofDex falls back to mock card data so the page still renders.

### Mindcase endpoints to verify

Base URL: `https://api.mindcase.co`  
Auth: `Authorization: Bearer ${MINDCASE_API_KEY}`  
Run: `POST /v1/data/{group}/{slug}/run?wait=true` with `{ "params": { ... } }`

| API | Params used | Fields mapped |
| --- | --- | --- |
| `twitter/profiles` | `inputs: [handle]`, `maxResults: 1` | `username`, `displayName`, `bio`, `profilePicture`, `followers`, `following`, `tweets` |
| `twitter/tweets` | `inputs: handle`, `maxResults: 36` | `tweetId`, `tweetText`, `postedDate`, `likes`, `retweets`, `replies`, `views`, `isReply` |
| `github/repositories` | `query: user:USERNAME`, `sort: updated`, `maxResults: 10` | `name`, `fullName`, `description`, `url`, `stars`, `language`, `updatedAt`, `owner` |

Confirm these paths and payload fields against [https://docs.mindcase.co/apis](https://docs.mindcase.co/apis) after adding a real key. Parsing lives in `src/lib/mindcase.ts` and is defensive on purpose.

### GitHub public API

`src/lib/github.ts` calls:

- `GET /users/{username}`
- `GET /users/{username}/repos?sort=updated&per_page=10`
- `GET /users/{username}/events/public?per_page=100`
- `GET /search/issues?q=author:{username}+is:pr`

Set optional `GITHUB_TOKEN` to raise rate limits.

## Caching and rate limits

Generated cards are cached for 24 hours by normalized `(handle, githubUsername)`.

- If `DATABASE_URL` is set, cache rows live in the Postgres `cards` table (`db/schema.sql`).
- If `DATABASE_URL` is unset, ProofDex uses an in-memory TTL cache.

Cache-miss generations are rate limited per IP so a burst of uncached handles cannot burn API credits or inflate stats.

## Analytics

### Vercel Web Analytics

`@vercel/analytics` is installed and `<Analytics />` is rendered in `src/app/layout.tsx`. Enable Web Analytics on the Vercel project when you deploy.

### PostHog

Set both:

- `NEXT_PUBLIC_POSTHOG_KEY`
- `NEXT_PUBLIC_POSTHOG_HOST`

If either value is missing, the client provider no-ops. No token or host fallback is hardcoded.

Tracked events:

- `card_generated` `{ has_github, cached, is_mock }`
- `card_mode_switched` `{ mode: 'retro' | 'proof_of_work' }`
- `card_downloaded` `{ mode }`
- `share_clicked` `{ channel: 'x' | 'linkedin' | 'copy_link' }`

### First-party Postgres events

1. Create a Postgres database.
2. Apply the schema: `psql "$DATABASE_URL" -f db/schema.sql`
3. Set `DATABASE_URL` and `VISITOR_HASH_SALT`.

`src/lib/events.ts` inserts rows with parameterized queries when `DATABASE_URL` is set, and no-ops otherwise. Visitors are stored as a daily salted SHA-256 `visitor_hash`, never as raw IPs. `POST /api/events` skips obvious bot user-agents.

## Break the Feed verification notes

`GET /api/stats` is a secret-gated, read-only summary for checking real usage.

- Send `Authorization: Bearer <STATS_SECRET>` or `x-stats-secret: <STATS_SECRET>`
- Missing/wrong secret → `401`
- `STATS_SECRET` unset → `503`

The payload returns aggregated counts for `unique_visitors`, `cards_generated`, `downloads`, and `shares`, broken down by `has_github`. Events with `is_mock = true` are excluded so demo traffic does not look like real users.

Example:

```bash
curl -H "Authorization: Bearer $STATS_SECRET" http://localhost:3000/api/stats
```

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Landing page, mint form, fictional showcase |
| `/card/[handle]` | Shareable card (`?gh=` optional) |
| `/api/card` | Build/fetch card JSON (`GET` or `POST`) |
| `/api/og/[handle]` | Dynamic Open Graph PNG |
| `/card/[handle]/opengraph-image` | Next.js file-convention OG image |
| `/api/events` | First-party client events |
| `/api/stats` | Secret-gated usage summary |

## Environment

See `.env.example`. Never commit real keys.

- `MINDCASE_API_KEY`
- `GITHUB_TOKEN`
- `NEXT_PUBLIC_POSTHOG_KEY`
- `NEXT_PUBLIC_POSTHOG_HOST`
- `DATABASE_URL`
- `STATS_SECRET`
- `VISITOR_HASH_SALT`
- `USE_MOCK_DATA`

Optional: `NEXT_PUBLIC_APP_URL` sets the public origin for Open Graph image URLs on self-hosted production. On Vercel, ProofDex uses `VERCEL_PROJECT_PRODUCTION_URL` or `VERCEL_URL` when that value is unset.
