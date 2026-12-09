CREATE TABLE owner_sessions (
  token_hash TEXT PRIMARY KEY NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX owner_sessions_expiry ON owner_sessions (expires_at);

CREATE TABLE sites (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  origin TEXT NOT NULL UNIQUE
);

CREATE TABLE tracking_events (
  id INTEGER PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES sites (id),
  kind TEXT NOT NULL CHECK (kind IN ('pageview', 'event')),
  path TEXT NOT NULL,
  name TEXT,
  occurred_at INTEGER NOT NULL,
  CHECK ((kind = 'pageview' AND name IS NULL) OR (kind = 'event' AND name IS NOT NULL))
);

CREATE INDEX tracking_events_site_time ON tracking_events (site_id, occurred_at);
