-- Migration 0014: Official HSK 1 sample reading Part 2 (Q26-30 matching, options A-F)
CREATE TABLE IF NOT EXISTS exam_matching_questions (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL DEFAULT 'official_hsk1_sample',
  syllabus_version TEXT NOT NULL DEFAULT '3.0',
  prompt_zh TEXT NOT NULL,
  option_a TEXT NOT NULL, option_b TEXT NOT NULL, option_c TEXT NOT NULL,
  option_d TEXT NOT NULL, option_e TEXT NOT NULL, option_f TEXT NOT NULL,
  correct_option TEXT NOT NULL CHECK (correct_option IN ('A','B','C','D','E','F')),
  is_official INTEGER NOT NULL DEFAULT 1
);
INSERT OR IGNORE INTO exam_matching_questions (id, source, syllabus_version, prompt_zh, option_a, option_b, option_c, option_d, option_e, option_f, correct_option, is_official) VALUES ('official-hsk1-m26', 'official_hsk1_sample', '3.0', '她是谁？？', '2500元。', '坐出租车。', '十岁了。', '我女朋友。', '没关系。', '好的，，谢谢！！', 'D', 1);
INSERT OR IGNORE INTO exam_matching_questions (id, source, syllabus_version, prompt_zh, option_a, option_b, option_c, option_d, option_e, option_f, correct_option, is_official) VALUES ('official-hsk1-m27', 'official_hsk1_sample', '3.0', '对不起。', '2500元。', '坐出租车。', '十岁了。', '我女朋友。', '没关系。', '好的，，谢谢！！', 'E', 1);
INSERT OR IGNORE INTO exam_matching_questions (id, source, syllabus_version, prompt_zh, option_a, option_b, option_c, option_d, option_e, option_f, correct_option, is_official) VALUES ('official-hsk1-m28', 'official_hsk1_sample', '3.0', '你女儿多大了？？', '2500元。', '坐出租车。', '十岁了。', '我女朋友。', '没关系。', '好的，，谢谢！！', 'C', 1);
INSERT OR IGNORE INTO exam_matching_questions (id, source, syllabus_version, prompt_zh, option_a, option_b, option_c, option_d, option_e, option_f, correct_option, is_official) VALUES ('official-hsk1-m29', 'official_hsk1_sample', '3.0', '你怎么回学校？？', '2500元。', '坐出租车。', '十岁了。', '我女朋友。', '没关系。', '好的，，谢谢！！', 'B', 1);
INSERT OR IGNORE INTO exam_matching_questions (id, source, syllabus_version, prompt_zh, option_a, option_b, option_c, option_d, option_e, option_f, correct_option, is_official) VALUES ('official-hsk1-m30', 'official_hsk1_sample', '3.0', '请问，，这个电视多少钱？？', '2500元。', '坐出租车。', '十岁了。', '我女朋友。', '没关系。', '好的，，谢谢！！', 'A', 1);
