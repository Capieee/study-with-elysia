import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync('migrations/0009_official_hsk3_complete.sql', 'utf8');
const body = src.split('\n')
  .filter((l) => l.startsWith('INSERT INTO vocabulary'))
  .map((l) => l.replace("'official-hsk3-v-", "'official-hsk3-final-v-"))
  .join('\n');

const header = [
  '-- Migration 0010: Replace partial 0008 vocabulary import with complete official HSK 3.0 word list',
  "DELETE FROM user_favorites WHERE entry_id IN (SELECT id FROM vocabulary WHERE id LIKE 'official-hsk3-v-%');",
  "DELETE FROM lesson_vocabulary WHERE vocabulary_id IN (SELECT id FROM vocabulary WHERE id LIKE 'official-hsk3-v-%');",
  "DELETE FROM vocabulary WHERE id LIKE 'official-hsk3-v-%';",
  "DELETE FROM lesson_vocabulary WHERE lesson_id = 'hsk3-l1-u1-l1';",
  "INSERT OR IGNORE INTO lesson_vocabulary (lesson_id, vocabulary_id, sort_order) SELECT 'hsk3-l1-u1-l1', id, ROW_NUMBER() OVER (ORDER BY simplified) FROM vocabulary WHERE source = 'official_hsk3_syllabus' AND hsk_level = 1;",
].join('\n');

writeFileSync('migrations/0010_official_hsk3_fix.sql', `${header}\n${body}\n`, 'utf8');
console.log(`Generated 0010 with ${body.split('\n').length} official vocabulary rows.`);
