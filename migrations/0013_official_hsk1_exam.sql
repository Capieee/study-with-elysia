-- Migration 0013: Official HSK 1 sample exam reading Part 4 (Q36-40) + official answer key
CREATE TABLE IF NOT EXISTS exam_questions (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL DEFAULT 'official_hsk1_sample',
  syllabus_version TEXT NOT NULL DEFAULT '3.0',
  skill TEXT NOT NULL CHECK (skill IN ('reading', 'listening')),
  prompt_zh TEXT NOT NULL,
  option_a TEXT NOT NULL, option_b TEXT NOT NULL, option_c TEXT NOT NULL,
  correct_option TEXT NOT NULL CHECK (correct_option IN ('A', 'B', 'C')),
  is_official INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS exam_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  correct_count INTEGER NOT NULL,
  total_questions INTEGER NOT NULL,
  answers_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
INSERT OR IGNORE INTO exam_questions (id, source, syllabus_version, skill, prompt_zh, option_a, option_b, option_c, correct_option, is_official) VALUES ('official-hsk1-q36', 'official_hsk1_sample', '3.0', 'reading', '它叫多多是我的好朋友也是我的家人多多是', '小学生', '他的家人', '他男朋友', 'B', 1);
INSERT OR IGNORE INTO exam_questions (id, source, syllabus_version, skill, prompt_zh, option_a, option_b, option_c, correct_option, is_official) VALUES ('official-hsk1-q37', 'official_hsk1_sample', '3.0', 'reading', '我星期天不上班要和孩子去看电影他星期天要', '上班', '看电影', '见同学', 'B', 1);
INSERT OR IGNORE INTO exam_questions (id, source, syllabus_version, skill, prompt_zh, option_a, option_b, option_c, correct_option, is_official) VALUES ('official-hsk1-q38', 'official_hsk1_sample', '3.0', 'reading', '妈妈中午做了面条儿大家都觉得好吃大家觉得什么好吃', '包子', '面包', '面条儿', 'C', 1);
INSERT OR IGNORE INTO exam_questions (id, source, syllabus_version, skill, prompt_zh, option_a, option_b, option_c, correct_option, is_official) VALUES ('official-hsk1-q39', 'official_hsk1_sample', '3.0', 'reading', '八点太早了我们九点半见吧他想几点见', '8:00', '9:00', '9:30', 'C', 1);
INSERT OR IGNORE INTO exam_questions (id, source, syllabus_version, skill, prompt_zh, option_a, option_b, option_c, correct_option, is_official) VALUES ('official-hsk1-q40', 'official_hsk1_sample', '3.0', 'reading', '我姐姐是医生她工作很忙姐姐', '工作忙', '还在读书', '到国外了', 'A', 1);
