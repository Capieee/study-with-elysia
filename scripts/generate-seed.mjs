/**
 * Reproducible seed generator for Phase 2 starter lexicon.
 * Sources:
 *  - Self-authored beginner set (not labelled official HSK material; is_official = 0).
 *  - Curated starter subset of CVDICT.u8 (CC BY-SA 4.0, Phong Phan), attribution in ATTRIBUTION.md.
 * Usage: node scripts/generate-seed.mjs
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const CVDICT_URL = 'https://raw.githubusercontent.com/ph0ngp/CVDICT/main/CVDICT.u8';
const NOW = '2026-12-30T00:00:00.000Z';

// Self-authored everyday beginner words with example sentences.
// These are NOT an official HSK 3.0 word list; is_official = 0.
const SELF_AUTHORED = [
  ['你', '你', 'nǐ', 'bạn', 'đại từ', 'Chào bạn!', 'Nǐ hǎo!', 'Xin chào!'],
  ['好', '好', 'hǎo', 'tốt, khỏe', 'tính từ', 'Tôi khỏe.', 'Wǒ hěn hǎo.', 'Tôi rất khỏe.'],
  ['我', '我', 'wǒ', 'tôi', 'đại từ', 'Tôi học tiếng Trung.', 'Wǒ xué Zhōngwén.', 'Tôi học tiếng Trung.'],
  ['是', '是', 'shì', 'là', 'động từ', 'Tôi là học sinh.', 'Wǒ shì xuésheng.', 'Tôi là học sinh.'],
  ['的', '的', 'de', 'trợ từ sở hữu', 'trợ từ', 'Sách của tôi', 'Wǒ de shū', 'Sách của tôi'],
  ['不', '不', 'bù', 'không', 'phó từ', 'Tôi không biết.', 'Wǒ bù zhīdào.', 'Tôi không biết.'],
  ['在', '在', 'zài', 'ở, đang', 'giới từ', 'Tôi ở Việt Nam.', 'Wǒ zài Yuènán.', 'Tôi ở Việt Nam.'],
  ['有', '有', 'yǒu', 'có', 'động từ', 'Tôi có sách.', 'Wǒ yǒu shū.', 'Tôi có sách.'],
  ['人', '人', 'rén', 'người', 'danh từ', 'Người Trung Quốc', 'Zhōngguó rén', 'Người Trung Quốc'],
  ['中', '中', 'zhōng', 'trung, ở giữa', 'danh từ', 'Trung Quốc', 'Zhōngguó', 'Trung Quốc'],
  ['国', '國', 'guó', 'quốc gia', 'danh từ', 'Trung Quốc', 'Zhōngguó', 'Trung Quốc'],
  ['中国', '中國', 'Zhōngguó', 'Trung Quốc', 'danh từ', 'Tôi đến từ Trung Quốc.', 'Wǒ lái zì Zhōngguó.', 'Tôi đến từ Trung Quốc.'],
  ['说', '說', 'shuō', 'nói', 'động từ', 'Tôi nói tiếng Trung.', 'Wǒ shuō Zhōngwén.', 'Tôi nói tiếng Trung.'],
  ['话', '話', 'huà', 'lời, chuyện', 'danh từ', 'Nói chuyện', 'shuō huà', 'Nói chuyện'],
  ['学', '學', 'xué', 'học', 'động từ', 'Học chữ Hán', 'xué Hànzì', 'Học chữ Hán'],
  ['习', '習', 'xí', 'ôn tập', 'động từ', 'Ôn tập mỗi ngày', 'měi tiān xí', 'Ôn tập mỗi ngày'],
  ['学习', '學習', 'xuéxí', 'học tập', 'động từ', 'Tôi học tập ở nhà.', 'Wǒ zài jiā xuéxí.', 'Tôi học tập ở nhà.'],
  ['学生', '學生', 'xuésheng', 'học sinh, sinh viên', 'danh từ', 'Tôi là học sinh.', 'Wǒ shì xuésheng.', 'Tôi là học sinh.'],
  ['老师', '老師', 'lǎoshī', 'giáo viên', 'danh từ', 'Cô ấy là giáo viên.', 'Tā shì lǎoshī.', 'Cô ấy là giáo viên.'],
  ['吗', '嗎', 'ma', 'trợ từ hỏi (có… không)', 'trợ từ', 'Bạn có khỏe không?', 'Nǐ hǎo ma?', 'Bạn có khỏe không?'],
  ['什么', '什麼', 'shénme', 'cái gì', 'đại từ', 'Đây là cái gì?', 'Zhè shì shénme?', 'Đây là cái gì?'],
  ['名字', '名字', 'míngzi', 'tên', 'danh từ', 'Tên bạn là gì?', 'Nǐ jiào shénme míngzi?', 'Tên bạn là gì?'],
  ['叫', '叫', 'jiào', 'gọi là, tên là', 'động từ', 'Tôi tên là Lan.', 'Wǒ jiào Lan.', 'Tôi tên là Lan.'],
  ['朋友', '朋友', 'péngyou', 'bạn bè', 'danh từ', 'Đây là bạn tôi.', 'Zhè shì wǒ de péngyou.', 'Đây là bạn tôi.'],
  ['谢谢', '謝謝', 'xièxie', 'cảm ơn', 'động từ', 'Cảm ơn bạn.', 'Xièxie nǐ.', 'Cảm ơn bạn.'],
  ['再见', '再見', 'zàijiàn', 'tạm biệt', 'động từ', 'Tạm biệt bạn!', 'Zàijiàn!', 'Tạm biệt!'],
  ['一', '一', 'yī', 'một', 'số từ', 'Một người', 'yī ge rén', 'Một người'],
  ['二', '二', 'èr', 'hai', 'số từ', 'Hai quyển sách', 'èr běn shū', 'Hai quyển sách'],
  ['三', '三', 'sān', 'ba', 'số từ', 'Ba ngày', 'sān tiān', 'Ba ngày'],
  ['四', '四', 'sì', 'bốn', 'số từ', 'Bốn mùa', 'sì ge jìjié', 'Bốn mùa'],
  ['五', '五', 'wǔ', 'năm', 'số từ', 'Năm phút', 'wǔ fēnzhōng', 'Năm phút'],
  ['六', '六', 'liù', 'sáu', 'số từ', 'Sáu người', 'liù ge rén', 'Sáu người'],
  ['七', '七', 'qī', 'bảy', 'số từ', 'Bảy ngày', 'qī tiān', 'Bảy ngày'],
  ['八', '八', 'bā', 'tám', 'số từ', 'Tám giờ', 'bā diǎn', 'Tám giờ'],
  ['九', '九', 'jiǔ', 'chín', 'số từ', 'Chín tháng', 'jiǔ ge yuè', 'Chín tháng'],
  ['十', '十', 'shí', 'mười', 'số từ', 'Mười phút', 'shí fēnzhōng', 'Mười phút'],
  ['今天', '今天', 'jīntiān', 'hôm nay', 'danh từ', 'Hôm nay tôi học.', 'Jīntiān wǒ xuéxí.', 'Hôm nay tôi học.'],
  ['明天', '明天', 'míngtiān', 'ngày mai', 'danh từ', 'Ngày mai tôi đi.', 'Míngtiān wǒ qù.', 'Ngày mai tôi đi.'],
  ['昨天', '昨天', 'zuótiān', 'hôm qua', 'danh từ', 'Hôm qua trời mưa.', 'Zuótiān xiàyǔ.', 'Hôm qua trời mưa.'],
  ['很', '很', 'hěn', 'rất', 'phó từ', 'Rất tốt', 'hěn hǎo', 'Rất tốt'],
  ['大', '大', 'dà', 'to, lớn', 'tính từ', 'Trường lớn', 'dà xuéxiào', 'Trường lớn'],
  ['小', '小', 'xiǎo', 'nhỏ', 'tính từ', 'Nhỏ xíu', 'hěn xiǎo', 'Rất nhỏ'],
  ['多', '多', 'duō', 'nhiều', 'tính từ', 'Nhiều người', 'hěn duō rén', 'Nhiều người'],
  ['少', '少', 'shǎo', 'ít', 'tính từ', 'Ít sách', 'hěn shǎo shū', 'Ít sách'],
  ['会', '會', 'huì', 'biết, có thể', 'động từ', 'Tôi biết nói tiếng Trung.', 'Wǒ huì shuō Zhōngwén.', 'Tôi biết nói tiếng Trung.'],
  ['想', '想', 'xiǎng', 'muốn, nghĩ', 'động từ', 'Tôi muốn học.', 'Wǒ xiǎng xué.', 'Tôi muốn học.'],
  ['要', '要', 'yào', 'cần, muốn', 'động từ', 'Tôi muốn uống nước.', 'Wǒ yào hē shuǐ.', 'Tôi muốn uống nước.'],
  ['吃', '吃', 'chī', 'ăn', 'động từ', 'Ăn cơm', 'chī fàn', 'Ăn cơm'],
  ['喝', '喝', 'hē', 'uống', 'động từ', 'Uống trà', 'hē chá', 'Uống trà'],
  ['饭', '飯', 'fàn', 'cơm, bữa ăn', 'danh từ', 'Bạn đã ăn cơm chưa?', 'Nǐ chī fàn le ma?', 'Bạn ăn cơm chưa?'],
  ['水', '水', 'shuǐ', 'nước', 'danh từ', 'Một ly nước', 'yī bēi shuǐ', 'Một ly nước'],
  ['茶', '茶', 'chá', 'trà', 'danh từ', 'Tôi uống trà.', 'Wǒ hē chá.', 'Tôi uống trà.'],
  ['书', '書', 'shū', 'sách', 'danh từ', 'Đây là sách của tôi.', 'Zhè shì wǒ de shū.', 'Đây là sách của tôi.'],
  ['字', '字', 'zì', 'chữ', 'danh từ', 'Học chữ Hán', 'xué Hànzì', 'Học chữ Hán'],
  ['文', '文', 'wén', 'văn, ngôn ngữ', 'danh từ', 'Tiếng Trung', 'Zhōngwén', 'Tiếng Trung'],
  ['中文', '中文', 'Zhōngwén', 'tiếng Trung', 'danh từ', 'Tôi học tiếng Trung.', 'Wǒ xué Zhōngwén.', 'Tôi học tiếng Trung.'],
  ['越南语', '越南語', 'Yuènányǔ', 'tiếng Việt', 'danh từ', 'Tôi nói tiếng Việt.', 'Wǒ shuō Yuènányǔ.', 'Tôi nói tiếng Việt.'],
  ['爱', '愛', 'ài', 'yêu, thích', 'động từ', 'Tôi yêu gia đình.', 'Wǒ ài jiā.', 'Tôi yêu gia đình.'],
  ['家', '家', 'jiā', 'nhà, gia đình', 'danh từ', 'Tôi ở nhà.', 'Wǒ zài jiā.', 'Tôi ở nhà.'],
  ['去', '去', 'qù', 'đi', 'động từ', 'Tôi đi học.', 'Wǒ qù xuéxí.', 'Tôi đi học.'],
  ['来', '來', 'lái', 'đến, lại', 'động từ', 'Hãy đến đây.', 'Qǐng lái zhèlǐ.', 'Hãy đến đây.'],
  ['看', '看', 'kàn', 'nhìn, xem', 'động từ', 'Xem sách', 'kàn shū', 'Xem sách'],
  ['听', '聽', 'tīng', 'nghe', 'động từ', 'Nghe nhạc', 'tīng yīnyuè', 'Nghe nhạc'],
  ['写', '寫', 'xiě', 'viết', 'động từ', 'Viết chữ Hán', 'xiě Hànzì', 'Viết chữ Hán'],
  ['读', '讀', 'dú', 'đọc', 'động từ', 'Đọc sách', 'dú shū', 'Đọc sách'],
];

function sql(value) {
  if (value === null || value === undefined) return 'NULL';
  return `'${String(value).replace(/'/g, "''")}'`;
}

function normalizePinyin(pinyin) {
  return pinyin
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[uü]/g, 'u')
    .replace(/[^a-z0-9 ]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function parseCvdictLine(line) {
  const match = /^(\S+)\s+(\S+)\s+\[([^\]]+)\]\s+\/([^/]+)\//.exec(line);
  if (!match) return null;
  const [, traditional, simplified, pinyin, meaningRaw] = match;
  const meanings = meaningRaw.split(';').map(s => s.trim()).filter(Boolean).join('; ');
  if (!meanings || meanings.length > 240) return null;
  const plain = normalizePinyin(pinyin);
  if (!plain || plain.length > 40) return null;
  return { traditional, simplified, pinyin, plain, meaning: meanings };
}

async function main() {
  const response = await fetch(CVDICT_URL);
  if (!response.ok) throw new Error(`CVDICT download failed: ${response.status}`);
  const lines = (await response.text())
    .split('\n')
    .filter((line) => line && !line.startsWith('#'));

  const parsed = lines.map(parseCvdictLine).filter(Boolean);
  const selfSimplified = new Set(SELF_AUTHORED.map((row) => row[0]));

  // Curated starter subset: single common Hanzi and short 2-character entries,
  // prioritizing entries with clean ASCII pinyin and concise meanings.
  const candidates = parsed.filter((e) => {
    if (selfSimplified.has(e.simplified)) return false;
    if (!/^[a-z0-9 ]+$/.test(e.plain)) return false;
    if ([...e.simplified].length > 2) return false;
    if (e.meaning.length > 120) return false;
    return true;
  });

  const bySimplified = new Map();
  for (const e of candidates) {
    if (!bySimplified.has(e.simplified)) bySimplified.set(e.simplified, e);
  }
  const starter = [...bySimplified.values()].slice(0, 1500);

  const rows = [];
  SELF_AUTHORED.forEach(([simplified, traditional, pinyin, meaning, pos, exZh, exPy, exVi], index) => {
    rows.push({
      id: `seed-self-${String(index + 1).padStart(4, '0')}`,
      simplified,
      traditional,
      pinyin,
      plain: normalizePinyin(pinyin),
      meaning,
      pos,
      hskLevel: 1,
      exampleZh: exZh,
      examplePy: exPy,
      exampleVi: exVi,
      source: 'self_authored',
      isOfficial: 0,
    });
  });

  starter.forEach((e, index) => {
    rows.push({
      id: `seed-cvdict-${String(index + 1).padStart(5, '0')}`,
      simplified: e.simplified,
      traditional: e.traditional,
      pinyin: e.pinyin,
      plain: e.plain,
      meaning: e.meaning,
      pos: null,
      hskLevel: null,
      exampleZh: null,
      examplePy: null,
      exampleVi: null,
      source: 'cvdict_starter',
      isOfficial: 0,
    });
  });

  // Self-authored course shell: HSK 3.0 levels 1–9 + one starter unit/lesson
  const statements = [
    '-- Migration 0004: Self-authored HSK 3.0 course shell + starter lexicon (CC BY-SA 4.0 CVDICT subset)',
    `INSERT OR IGNORE INTO courses (id, slug, title_vi, description_vi, syllabus_version, target_language, source, is_official, created_at, updated_at) VALUES ('course-hsk3', 'hsk-3-0', 'Lộ trình HSK 3.0', 'Lộ trình 9 cấp tự biên theo cấu trúc HSK 3.0 (2025); nội dung đang được xây dựng.', '3.0', 'zh-Hans', 'self_authored', 0, '${NOW}', '${NOW}');`,
  ];

  for (let level = 1; level <= 9; level++) {
    statements.push(
      `INSERT OR IGNORE INTO course_levels (id, course_id, level_number, title_vi, syllabus_version, source, is_official, sort_order) VALUES ('hsk3-level-${level}', 'course-hsk3', ${level}, 'HSK ${level}', '3.0', 'self_authored', 0, ${level});`,
    );
  }
  statements.push(
    `INSERT OR IGNORE INTO units (id, level_id, unit_number, title_vi, sort_order) VALUES ('hsk3-l1-u1', 'hsk3-level-1', 1, 'Chào hỏi & giới thiệu bản thân', 1);`,
    `INSERT OR IGNORE INTO lessons (id, unit_id, lesson_number, title_vi, objectives_json, status, sort_order) VALUES ('hsk3-l1-u1-l1', 'hsk3-l1-u1', 1, 'Xin chào, tôi là…', '["Chào hỏi cơ bản","Giới thiệu tên","Dùng trợ từ hỏi ma"]', 'draft', 1);`,
  );

  for (const r of rows) {
    statements.push(
      `INSERT OR IGNORE INTO vocabulary (id, simplified, traditional, pinyin, pinyin_plain, vietnamese_meaning, part_of_speech, hsk_level, syllabus_version, topic, example_chinese, example_pinyin, example_vietnamese, source, is_official, created_at, updated_at) VALUES (` +
      [sql(r.id), sql(r.simplified), sql(r.traditional), sql(r.pinyin), sql(r.plain), sql(r.meaning), sql(r.pos), r.hskLevel === null ? 'NULL' : String(r.hskLevel), sql('3.0'), sql(r.hskLevel === 1 ? 'Chào hỏi & cơ bản' : null), sql(r.exampleZh), sql(r.examplePy), sql(r.exampleVi), sql(r.source), r.isOfficial, sql(NOW), sql(NOW)].join(', ') + `);`,
    );
  }

  const output = resolve('migrations/0004_seed_lexicon.sql');
  writeFileSync(output, statements.join('\n') + '\n', 'utf8');
  console.log(`Generated ${output}: ${rows.length} vocabulary rows (${SELF_AUTHORED.length} self-authored, ${starter.length} CVDICT starter), 9 HSK 3.0 levels.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
