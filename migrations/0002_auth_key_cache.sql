-- Migration 0002: Cache converted Firebase public keys to reduce cold-start CPU on Workers Free.
CREATE TABLE IF NOT EXISTS auth_key_cache (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  keys_json TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  updated_at TEXT NOT NULL
);
