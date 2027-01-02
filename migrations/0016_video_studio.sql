-- Migration 0016: Phase 5 YouTube Learning Studio (user-provided subtitles only)
CREATE TABLE IF NOT EXISTS video_resources (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  youtube_id TEXT NOT NULL CHECK (length(youtube_id) = 11),
  title TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  UNIQUE (user_id, youtube_id)
);

CREATE TABLE IF NOT EXISTS subtitle_tracks (
  id TEXT PRIMARY KEY,
  video_id TEXT NOT NULL REFERENCES video_resources(id) ON DELETE CASCADE,
  provenance TEXT NOT NULL CHECK (provenance IN ('user_provided')),
  format TEXT NOT NULL CHECK (format IN ('vtt', 'srt')),
  cues_json TEXT NOT NULL,
  cue_count INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS video_notes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  video_id TEXT NOT NULL REFERENCES video_resources(id) ON DELETE CASCADE,
  start_sec REAL NOT NULL,
  sentence TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_video_notes_user_video ON video_notes(user_id, video_id, created_at);
