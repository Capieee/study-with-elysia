-- Migration 0015: Clean duplicate punctuation from official HSK 1 matching questions
UPDATE exam_matching_questions SET prompt_zh = '她是谁？', option_a = '2500元。', option_b = '坐出租车。', option_c = '十岁了。', option_d = '我女朋友。', option_e = '没关系。', option_f = '好的，谢谢！' WHERE id = 'official-hsk1-m26';
UPDATE exam_matching_questions SET prompt_zh = '对不起。', option_a = '2500元。', option_b = '坐出租车。', option_c = '十岁了。', option_d = '我女朋友。', option_e = '没关系。', option_f = '好的，谢谢！' WHERE id = 'official-hsk1-m27';
UPDATE exam_matching_questions SET prompt_zh = '你女儿多大了？', option_a = '2500元。', option_b = '坐出租车。', option_c = '十岁了。', option_d = '我女朋友。', option_e = '没关系。', option_f = '好的，谢谢！' WHERE id = 'official-hsk1-m28';
UPDATE exam_matching_questions SET prompt_zh = '你怎么回学校？', option_a = '2500元。', option_b = '坐出租车。', option_c = '十岁了。', option_d = '我女朋友。', option_e = '没关系。', option_f = '好的，谢谢！' WHERE id = 'official-hsk1-m29';
UPDATE exam_matching_questions SET prompt_zh = '请问，这个电视多少钱？', option_a = '2500元。', option_b = '坐出租车。', option_c = '十岁了。', option_d = '我女朋友。', option_e = '没关系。', option_f = '好的，谢谢！' WHERE id = 'official-hsk1-m30';
