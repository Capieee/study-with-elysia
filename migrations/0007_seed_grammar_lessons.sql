-- Migration 0007: Self-authored HSK 1-oriented grammar + starter lesson links (not official HSK material)
INSERT OR IGNORE INTO grammar (id, title, pinyin, structure, usage_vi, hsk_level, syllabus_version, category, common_mistakes_vi, comparison_vi, source, is_official, created_at, updated_at) VALUES
('gram-01', 'Câu khẳng định với 是', 'shì', 'A 是 B', 'Dùng để khẳng định A là B (danh từ hoặc nhóm danh từ). Không dùng 是 trước tính từ.', 1, '3.0', 'Câu cơ bản', 'Sai: 我是很好 → Đúng: 我很好 (tính từ không cần 是).', '是 = "là" (giữa hai danh từ); 很 = "rất" (trước tính từ).', 'self_authored', 0, '2026-12-30T00:00:00.000Z', '2026-12-30T00:00:00.000Z'),
('gram-02', 'Phủ định với 不', 'bù', '主 不 动/形', 'Đặt 不 ngay trước động từ hoặc tính từ để phủ định ở hiện tại/tương lai.', 1, '3.0', 'Phủ định', 'Không nhầm 不 với 没: 我不喝茶 = tôi không uống trà (thói quen/ý định).', '不: phủ định chung; 没: chưa xảy ra / không có trong quá khứ (học ở cấp sau).', 'self_authored', 0, '2026-12-30T00:00:00.000Z', '2026-12-30T00:00:00.000Z'),
('gram-03', 'Câu hỏi có/không với 吗', 'ma', '陈述句 + 吗？', 'Thêm 吗 vào cuối câu trần thuật để hỏi "có … không?".', 1, '3.0', 'Câu hỏi', 'Không dùng 吗 cùng 什么 trong cùng một câu: 你叫什么名字？ (không thêm 吗).', '吗 = hỏi xác nhận; 呢 = hỏi ngược lại ("còn bạn thì sao?").', 'self_authored', 0, '2026-12-30T00:00:00.000Z', '2026-12-30T00:00:00.000Z'),
('gram-04', 'Trợ từ sở hữu 的', 'de', 'A 的 B', 'Biểu thị "của": A 的 B = B của A.', 1, '3.0', 'Trợ từ', 'Sai: 我学习中文的时候 nói gọn thành 我学习中文 (chủ ngữ + động từ không cần 的).', '的 nối sở hữu/định ngữ; 得 và 地 có chức năng khác (học sau).', 'self_authored', 0, '2026-12-30T00:00:00.000Z', '2026-12-30T00:00:00.000Z'),
('gram-05', 'Động từ 有 (có)', 'yǒu', 'A 有 B', 'Diễn tả sở hữu hoặc sự tồn tại: A có B.', 1, '3.0', 'Động từ cơ bản', 'Sai: 我是书 → Đúng: 我有书 (tôi có sách).', '有 = có/sở hữu; 是 = là/đồng nhất.', 'self_authored', 0, '2026-12-30T00:00:00.000Z', '2026-12-30T00:00:00.000Z'),
('gram-06', 'Giới từ 在 (ở tại)', 'zài', 'A 在 + 地点', 'Chỉ nơi chốn hoặc vị trí: A ở tại ….', 1, '3.0', 'Vị trí', 'Không lặp 在: Đúng 我在家 (tôi ở nhà).', '在 = đang/status ở tại; 去 = đi đến một nơi.', 'self_authored', 0, '2026-12-30T00:00:00.000Z', '2026-12-30T00:00:00.000Z'),
('gram-07', 'Ý muốn với 想 / 要', 'xiǎng / yào', '主 想/要 + 动', '想 = muốn/định; 要 = cần/muốn mạnh hơn, đôi khi mang sắc thái yêu cầu.', 1, '3.0', 'Động từ năng lực & ý muốn', 'Dùng 要 với người lớn tuổi có thể nghe như mệnh lệnh; khi lịch sự dùng 想 hoặc 请.', '想 (muốn, nhẹ nhàng) vs 要 (cần, quyết định).', 'self_authored', 0, '2026-12-30T00:00:00.000Z', '2026-12-30T00:00:00.000Z'),
('gram-08', 'Năng lực với 会', 'huì', '主 会 + 动', 'Diễn tả biết làm một việc do học tập/kỹ năng.', 1, '3.0', 'Động từ năng lực & ý muốn', '会 chỉ kỹ năng, không dùng thay cho 能 ("có thể/được phép" trong hoàn cảnh cụ thể).', '会 = biết làm; 想 = muốn làm.', 'self_authored', 0, '2026-12-30T00:00:00.000Z', '2026-12-30T00:00:00.000Z'),
('gram-09', 'Lượng từ cơ bản: 个 / 本 / 杯', 'gè / běn / bēi', '数 + 量 + 名', 'Số từ phải đi cùng lượng từ trước danh từ.', 1, '3.0', 'Lượng từ', 'Sai: 一书, 一水 → Đúng: 一本书, 一杯水.', '个: lượng từ chung; 本: sách/tài liệu; 杯: ly/cốc.', 'self_authored', 0, '2026-12-30T00:00:00.000Z', '2026-12-30T00:00:00.000Z'),
('gram-10', 'Hỏi tên và hỏi sự vật', 'shénme / jiào', '你叫什么名字？ / 这是什么？', '叫什么名字 = tên là gì; 什么 = cái gì.', 1, '3.0', 'Câu hỏi', 'Sai: 你是什么名字？ → Đúng: 你叫什么名字？', '什么 hỏi sự vật; 谁 hỏi người (học sau).', 'self_authored', 0, '2026-12-30T00:00:00.000Z', '2026-12-30T00:00:00.000Z');

INSERT OR IGNORE INTO grammar_examples (id, grammar_id, chinese, pinyin, vietnamese, source, is_official) VALUES
('gex-01a', 'gram-01', '我是学生。', 'Wǒ shì xuésheng.', 'Tôi là học sinh.', 'self_authored', 0),
('gex-01b', 'gram-01', '他是中国人。', 'Tā shì Zhōngguó rén.', 'Anh ấy là người Trung Quốc.', 'self_authored', 0),
('gex-02a', 'gram-02', '我不喝茶。', 'Wǒ bù hē chá.', 'Tôi không uống trà.', 'self_authored', 0),
('gex-02b', 'gram-02', '今天不冷。', 'Jīntiān bù lěng.', 'Hôm nay không lạnh.', 'self_authored', 0),
('gex-03a', 'gram-03', '你好吗？', 'Nǐ hǎo ma?', 'Bạn có khỏe không?', 'self_authored', 0),
('gex-03b', 'gram-03', '你吃饭了吗？', 'Nǐ chī fàn le ma?', 'Bạn ăn cơm chưa?', 'self_authored', 0),
('gex-04a', 'gram-04', '这是我的书。', 'Zhè shì wǒ de shū.', 'Đây là sách của tôi.', 'self_authored', 0),
('gex-04b', 'gram-04', '她是我们的老师。', 'Tā shì wǒmen de lǎoshī.', 'Cô ấy là giáo viên của chúng tôi.', 'self_authored', 0),
('gex-05a', 'gram-05', '我有一本书。', 'Wǒ yǒu yī běn shū.', 'Tôi có một quyển sách.', 'self_authored', 0),
('gex-05b', 'gram-05', '他有一个朋友。', 'Tā yǒu yī ge péngyou.', 'Anh ấy có một người bạn.', 'self_authored', 0),
('gex-06a', 'gram-06', '我在越南学习中文。', 'Wǒ zài Yuènán xuéxí Zhōngwén.', 'Tôi học tiếng Trung tại Việt Nam.', 'self_authored', 0),
('gex-06b', 'gram-06', '老师在家。', 'Lǎoshī zài jiā.', 'Giáo viên ở nhà.', 'self_authored', 0),
('gex-07a', 'gram-07', '我想学中文。', 'Wǒ xiǎng xué Zhōngwén.', 'Tôi muốn học tiếng Trung.', 'self_authored', 0),
('gex-07b', 'gram-07', '我要喝水。', 'Wǒ yào hē shuǐ.', 'Tôi cần uống nước.', 'self_authored', 0),
('gex-08a', 'gram-08', '我会说中文。', 'Wǒ huì shuō Zhōngwén.', 'Tôi biết nói tiếng Trung.', 'self_authored', 0),
('gex-08b', 'gram-08', '他会写汉字。', 'Tā huì xiě Hànzì.', 'Anh ấy biết viết chữ Hán.', 'self_authored', 0),
('gex-09a', 'gram-09', '一杯茶', 'yī bēi chá', 'một ly trà', 'self_authored', 0),
('gex-09b', 'gram-09', '三个朋友', 'sān ge péngyou', 'ba người bạn', 'self_authored', 0),
('gex-10a', 'gram-10', '你叫什么名字？', 'Nǐ jiào shénme míngzi?', 'Tên bạn là gì?', 'self_authored', 0),
('gex-10b', 'gram-10', '这是什么？', 'Zhè shì shénme?', 'Đây là cái gì?', 'self_authored', 0);

INSERT OR IGNORE INTO lesson_grammar (lesson_id, grammar_id, sort_order) VALUES
('hsk3-l1-u1-l1', 'gram-01', 1), ('hsk3-l1-u1-l1', 'gram-03', 2),
('hsk3-l1-u1-l1', 'gram-04', 3), ('hsk3-l1-u1-l1', 'gram-10', 4);

INSERT OR IGNORE INTO lesson_vocabulary (lesson_id, vocabulary_id, sort_order)
SELECT 'hsk3-l1-u1-l1', id, ROW_NUMBER() OVER (ORDER BY simplified)
FROM vocabulary WHERE source = 'self_authored';
