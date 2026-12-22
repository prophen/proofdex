-- ProofDex Postgres schema: 24h card cache + first-party analytics events.
-- Apply with: psql "$DATABASE_URL" -f db/schema.sql

CREATE TABLE IF NOT EXISTS cards (
  cache_key TEXT PRIMARY KEY,
  handle TEXT NOT NULL,
  github_username TEXT,
  payload JSONB NOT NULL,
  is_mock BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS cards_handle_idx ON cards (handle);
CREATE INDEX IF NOT EXISTS cards_expires_at_idx ON cards (expires_at);

CREATE TABLE IF NOT EXISTS events (
  id BIGSERIAL PRIMARY KEY,
  event_type TEXT NOT NULL,
  handle TEXT,
  has_github BOOLEAN NOT NULL DEFAULT FALSE,
  visitor_hash TEXT,
  referrer TEXT,
  is_mock BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Unique visitors: COUNT(DISTINCT visitor_hash) WHERE is_mock = FALSE
CREATE INDEX IF NOT EXISTS events_visitor_hash_idx ON events (visitor_hash);
CREATE INDEX IF NOT EXISTS events_created_at_idx ON events (created_at);
CREATE INDEX IF NOT EXISTS events_type_mock_idx ON events (event_type, is_mock);

-- Real card generations, excluding demo/mock traffic
CREATE INDEX IF NOT EXISTS events_real_generations_idx
  ON events (event_type, has_github, created_at)
  WHERE is_mock = FALSE;
