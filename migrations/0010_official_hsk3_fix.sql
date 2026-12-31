-- Migration 0010: Replace partial 0008 vocabulary import with complete official HSK 3.0 word list
DELETE FROM user_favorites WHERE entry_id IN (SELECT id FROM vocabulary WHERE id LIKE 'official-hsk3-v-%');
DELETE FROM lesson_vocabulary WHERE vocabulary_id IN (SELECT id FROM vocabulary WHERE id LIKE 'official-hsk3-v-%');
DELETE FROM vocabulary WHERE id LIKE 'official-hsk3-v-%';
DELETE FROM lesson_vocabulary WHERE lesson_id = 'hsk3-l1-u1-l1';
INSERT OR IGNORE INTO lesson_vocabulary (lesson_id, vocabulary_id, sort_order) SELECT 'hsk3-l1-u1-l1', id, ROW_NUMBER() OVER (ORDER BY simplified) FROM vocabulary WHERE source = 'official_hsk3_syllabus' AND hsk_level = 1;

