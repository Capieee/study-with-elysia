-- Migration 0006: Grammar details, lesson links and persisted placement attempts
ALTER TABLE grammar ADD COLUMN pinyin TEXT;
ALTER TABLE grammar ADD COLUMN common_mistakes_vi TEXT;
ALTER TABLE grammar ADD COLUMN comparison_vi TEXT;

CREATE TABLE IF NOT EXISTS grammar_examples (
  id TEXT PRIMARY KEY,
  grammar_id TEXT NOT NULL REFERENCES grammar(id) ON DELETE CASCADE,
  chinese TEXT NOT NULL,
  pinyin TEXT NOT NULL,
  vietnamese TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'self_authored',
  is_official INTEGER NOT NULL DEFAULT 0 CHECK (is_official IN (0, 1))
);

CREATE INDEX IF NOT EXISTS idx_grammar_examples_grammar ON grammar_examples(grammar_id);

CREATE TABLE IF NOT EXISTS grammar_favorites (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  grammar_id TEXT NOT NULL REFERENCES grammar(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, grammar_id)
);

CREATE TABLE IF NOT EXISTS lesson_vocabulary (
  lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  vocabulary_id TEXT NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (lesson_id, vocabulary_id)
);

CREATE TABLE IF NOT EXISTS lesson_grammar (
  lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  grammar_id TEXT NOT NULL REFERENCES grammar(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (lesson_id, grammar_id)
);

CREATE TABLE IF NOT EXISTS placement_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recommended_level INTEGER NOT NULL CHECK (recommended_level BETWEEN 1 AND 9),
  correct_count INTEGER NOT NULL,
  total_questions INTEGER NOT NULL,
  answers_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_placement_user_created ON placement_attempts(user_id, created_at);
