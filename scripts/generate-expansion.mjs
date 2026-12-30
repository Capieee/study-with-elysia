/**
 * Generates migration 0005 with pedagogically relevant beginner compounds
 * built from the self-authored core character set, sourced from CVDICT.u8 (CC BY-SA 4.0).
 * Never rewrites an already applied migration.
 * Usage: node scripts/generate-expansion.mjs
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const CVDICT_URL = 'https://raw.githubusercontent.com/ph0ngp/CVDICT/main/CVDICT.u8';
const NOW = '2026-12-30T00:00:00.000Z';
const CHARS = new Set([...'你好我是的不在有人中国说话学习生老师什么名字叫朋友谢谢再见一二三四五六七八九十今天明昨天很小多少会想要吃喝饭水茶书字文爱家去来看听写读']);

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
  const meaning = meaningRaw.split(';').map((s) => s.trim()).filter(Boolean).join('; ');
  if (!meaning || meaning.length > 120) return null;
  const plain = normalizePinyin(pinyin.replace(/[1-5]/g, ' '));
  if (!plain || plain.length > 40 || !/^[a-z0-9 ]+$/.test(plain)) return null;
  return { traditional, simplified, pinyin, plain, meaning };
}

async function main() {
  const response = await fetch(CVDICT_URL);
  if (!response.ok) throw new Error(`CVDICT download failed: ${response.status}`);
  const parsed = (await response.text())
    .split('\n')
    .filter((line) => line && !line.startsWith('#'))
    .map(parseCvdictLine)
    .filter(Boolean);

  const bySimplified = new Map();
  for (const e of parsed) {
    if (!bySimplified.has(e.simplified)) bySimplified.set(e.simplified, e);
  }

  const compounds = [];
  const singleChars = [];
  for (const e of bySimplified.values()) {
    const chars = [...e.simplified];
    if (chars.length === 0 || chars.length > 2) continue;
    if (chars.every((ch) => CHARS.has(ch))) compounds.push(e);
    else if (chars.length === 1 && CHARS.has(chars[0])) singleChars.push(e);
  }

  const selected = [...compounds.slice(0, 1000), ...singleChars.slice(0, 400)];
  const statements = [
    '-- Migration 0005: Beginner compound expansion from CVDICT (CC BY-SA 4.0)',
  ];
  selected.forEach((e, index) => {
    statements.push(
      `INSERT OR IGNORE INTO vocabulary (id, simplified, traditional, pinyin, pinyin_plain, vietnamese_meaning, part_of_speech, hsk_level, syllabus_version, topic, example_chinese, example_pinyin, example_vietnamese, source, is_official, created_at, updated_at) VALUES (` +
      [
        sql(`seed-exp-${String(index + 1).padStart(5, '0')}`),
        sql(e.simplified), sql(e.traditional), sql(e.pinyin), sql(e.plain), sql(e.meaning),
        'NULL', 'NULL', sql('3.0'), sql('Từ ghép cơ bản'),
        'NULL', 'NULL', 'NULL', sql('cvdict_starter'), 0, sql(NOW), sql(NOW),
      ].join(', ') + `);`,
    );
  });

  const output = resolve('migrations/0005_seed_expansion.sql');
  writeFileSync(output, statements.join('\n') + '\n', 'utf8');
  console.log(`Generated ${output}: ${selected.length} rows (${compounds.length} eligible beginner compounds, ${singleChars.length} single chars).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
