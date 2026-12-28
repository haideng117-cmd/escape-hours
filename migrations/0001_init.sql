-- ESCAPE HOURS Play Telemetry & Post-Clear Feedback Schema
CREATE TABLE IF NOT EXISTS plays (
  id TEXT PRIMARY KEY,
  write_token_hash TEXT NOT NULL,
  game_id TEXT NOT NULL,
  elapsed_sec INTEGER NOT NULL,
  hints_used INTEGER NOT NULL,
  run_number INTEGER NOT NULL DEFAULT 1,
  is_first_clear INTEGER NOT NULL DEFAULT 1,
  is_outlier INTEGER NOT NULL DEFAULT 0,
  rating INTEGER CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
  comment TEXT,
  device_type TEXT NOT NULL DEFAULT 'unknown',
  player_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  rated_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_plays_game_created
  ON plays (game_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_plays_game_first
  ON plays (game_id, is_first_clear, is_outlier);

CREATE INDEX IF NOT EXISTS idx_plays_player_game
  ON plays (game_id, player_hash);

CREATE INDEX IF NOT EXISTS idx_plays_rated
  ON plays (rated_at DESC);
