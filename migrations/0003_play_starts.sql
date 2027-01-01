-- Unique player play-start tracking per game (privacy-safe salted hash, 1 row per player x game)
CREATE TABLE IF NOT EXISTS play_starts (
  game_id TEXT NOT NULL,
  player_hash TEXT NOT NULL,
  start_count INTEGER NOT NULL DEFAULT 1,
  device_type TEXT NOT NULL DEFAULT 'unknown',
  first_started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  last_started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  PRIMARY KEY (game_id, player_hash)
);

CREATE INDEX IF NOT EXISTS idx_play_starts_game
  ON play_starts (game_id);
