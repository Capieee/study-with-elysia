-- Migration 0003: Phase 2 content model (HSK 3.0-ready, syllabus_version on every HSK-tagged row)
CREATE TABLE IF NOT EXISTS courses (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title_vi TEXT NOT NULL,
  description_vi TEXT NOT NULL DEFAULT '',
  syllabus_version TEXT NOT NULL DEFAULT '3.0',
  target_language TEXT NOT NULL DEFAULT 'zh-Hans',
  source TEXT NOT NULL DEFAULT 'self_authored',
  is_official INTEGER NOT NULL DEFAULT 0 CHECK (is_official IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS course_levels (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  level_number INTEGER NOT NULL CHECK (level_number BETWEEN 1 AND 9),
  title_vi TEXT NOT NULL,
  syllabus_version TEXT NOT NULL DEFAULT '3.0',
  source TEXT NOT NULL DEFAULT 'self_authored',
  is_official INTEGER NOT NULL DEFAULT 0 CHECK (is_official IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (course_id, level_number)
);

CREATE TABLE IF NOT EXISTS units (
  id TEXT PRIMARY KEY,
  level_id TEXT NOT NULL REFERENCES course_levels(id) ON DELETE CASCADE,
  unit_number INTEGER NOT NULL,
  title_vi TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (level_id, unit_number)
);

CREATE TABLE IF NOT EXISTS lessons (
  id TEXT PRIMARY KEY,
  unit_id TEXT NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  lesson_number INTEGER NOT NULL,
  title_vi TEXT NOT NULL,
  objectives_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (unit_id, lesson_number)
);

CREATE TABLE IF NOT EXISTS vocabulary (
  id TEXT PRIMARY KEY,
  simplified TEXT NOT NULL,
  traditional TEXT,
  pinyin TEXT NOT NULL,
  pinyin_plain TEXT NOT NULL,
  vietnamese_meaning TEXT NOT NULL,
  part_of_speech TEXT,
  hsk_level INTEGER CHECK (hsk_level BETWEEN 1 AND 9),
  syllabus_version TEXT NOT NULL DEFAULT '3.0',
  topic TEXT,
  example_chinese TEXT,
  example_pinyin TEXT,
  example_vietnamese TEXT,
  source TEXT NOT NULL DEFAULT 'self_authored',
  is_official INTEGER NOT NULL DEFAULT 0 CHECK (is_official IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (simplified, pinyin)
);

CREATE TABLE IF NOT EXISTS grammar (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  structure TEXT NOT NULL,
  usage_vi TEXT NOT NULL,
  hsk_level INTEGER CHECK (hsk_level BETWEEN 1 AND 9),
  syllabus_version TEXT NOT NULL DEFAULT '3.0',
  category TEXT,
  source TEXT NOT NULL DEFAULT 'self_authored',
  is_official INTEGER NOT NULL DEFAULT 0 CHECK (is_official IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_vocab_simplified ON vocabulary(simplified);
CREATE INDEX IF NOT EXISTS idx_vocab_pinyin_plain ON vocabulary(pinyin_plain);
CREATE INDEX IF NOT EXISTS idx_vocab_meaning ON vocabulary(vietnamese_meaning);
CREATE INDEX IF NOT EXISTS idx_vocab_hsk_source ON vocabulary(hsk_level, source);

CREATE TABLE IF NOT EXISTS user_favorites (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entry_id TEXT NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, entry_id)
);

CREATE TABLE IF NOT EXISTS search_history (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('dictionary', 'vocabulary', 'grammar')),
  query TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_search_history_user_created ON search_history(user_id, created_at);
