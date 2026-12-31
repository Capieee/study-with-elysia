import type {
  CourseDetail,
  DictionaryQuery,
  Paginated,
  VocabularyEntry,
} from '../../shared/content';
import { normalizePinyinQuery } from '../lib/pinyin';

interface VocabRow {
  id: string;
  simplified: string;
  traditional: string | null;
  pinyin: string;
  pinyin_plain: string;
  vietnamese_meaning: string;
  part_of_speech: string | null;
  hsk_level: number | null;
  syllabus_version: string;
  topic: string | null;
  example_chinese: string | null;
  example_pinyin: string | null;
  example_vietnamese: string | null;
  source: 'official_hsk3_syllabus' | 'cvdict_starter';
  is_official: number;
  is_favorite?: number;
}

function mapVocab(row: VocabRow): VocabularyEntry {
  return {
    id: row.id,
    simplified: row.simplified,
    traditional: row.traditional,
    pinyin: row.pinyin,
    vietnameseMeaning: row.vietnamese_meaning,
    partOfSpeech: row.part_of_speech,
    hskLevel: row.hsk_level,
    syllabusVersion: row.syllabus_version,
    topic: row.topic,
    exampleChinese: row.example_chinese,
    examplePinyin: row.example_pinyin,
    exampleVietnamese: row.example_vietnamese,
    source: row.source,
    isOfficial: row.is_official === 1,
    ...(row.is_favorite === undefined ? {} : { isFavorite: row.is_favorite === 1 }),
  };
}

const SELECT_COLS = `v.id, v.simplified, v.traditional, v.pinyin, v.pinyin_plain,
  v.vietnamese_meaning, v.part_of_speech, v.hsk_level, v.syllabus_version, v.topic,
  v.example_chinese, v.example_pinyin, v.example_vietnamese, v.source, v.is_official`;

function escapeLike(input: string): string {
  return input.replace(/[\\%_]/g, '\\$&');
}

export function buildSearchClause(query: DictionaryQuery): {
  where: string;
  params: (string | number)[];
} {
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (query.q) {
    const q = query.q;
    const hasHan = /[\u3400-\u9fff]/.test(q);
    const plain = normalizePinyinQuery(q);
    const clauses: string[] = [];

    if (hasHan) {
      const escaped = escapeLike(q);
      clauses.push('(v.simplified LIKE ? ESCAPE \'\\\' OR v.traditional LIKE ? ESCAPE \'\\\')');
      params.push(`${escaped}%`, `${escaped}%`);
    }
    if (plain && !hasHan) {
      clauses.push('v.pinyin_plain LIKE ? ESCAPE \'\\\'');
      params.push(`${escapeLike(plain)}%`);
    }
    if (!hasHan) {
      clauses.push('v.vietnamese_meaning LIKE ? ESCAPE \'\\\' COLLATE NOCASE');
      params.push(`%${escapeLike(q)}%`);
    }
    if (clauses.length > 0) conditions.push(`(${clauses.join(' OR ')})`);
  }

  if (query.hskLevel !== undefined) {
    conditions.push('v.hsk_level = ?');
    params.push(query.hskLevel);
  }
  if (query.source !== undefined) {
    conditions.push('v.source = ?');
    params.push(query.source);
  }

  return {
    where: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '',
    params,
  };
}

export async function searchVocabulary(
  d1: D1Database,
  query: DictionaryQuery,
  userId: string,
): Promise<Paginated<VocabularyEntry>> {
  const { where, params } = buildSearchClause(query);
  const countRow = await d1.prepare(`SELECT COUNT(*) AS total FROM vocabulary v ${where}`)
    .bind(...params).first<{ total: number }>();

  const offset = (query.page - 1) * query.limit;
  const rows = await d1.prepare(
    `SELECT ${SELECT_COLS}, CASE WHEN f.entry_id IS NULL THEN 0 ELSE 1 END AS is_favorite
     FROM vocabulary v
     LEFT JOIN user_favorites f ON f.entry_id = v.id AND f.user_id = ?
     ${where}
     ORDER BY v.hsk_level IS NULL, v.hsk_level, v.simplified
     LIMIT ? OFFSET ?`,
  ).bind(userId, ...params, query.limit, offset).all<VocabRow>();

  return {
    items: (rows.results ?? []).map(mapVocab),
    total: countRow?.total ?? 0,
    page: query.page,
    limit: query.limit,
  };
}

export async function getVocabularyById(
  d1: D1Database,
  id: string,
  userId: string,
): Promise<VocabularyEntry | null> {
  const row = await d1.prepare(
    `SELECT ${SELECT_COLS}, CASE WHEN f.entry_id IS NULL THEN 0 ELSE 1 END AS is_favorite
     FROM vocabulary v
     LEFT JOIN user_favorites f ON f.entry_id = v.id AND f.user_id = ?
     WHERE v.id = ? LIMIT 1`,
  ).bind(userId, id).first<VocabRow>();
  return row ? mapVocab(row) : null;
}

export async function getCourseDetail(d1: D1Database, slug: string): Promise<CourseDetail | null> {
  const course = await d1.prepare(
    `SELECT id, slug, title_vi, description_vi, syllabus_version
     FROM courses WHERE slug = ? LIMIT 1`,
  ).bind(slug).first<{
    id: string;
    slug: string;
    title_vi: string;
    description_vi: string;
    syllabus_version: string;
  }>();
  if (!course) return null;

  const levels = await d1.prepare(
    `SELECT l.id, l.level_number, l.title_vi, l.syllabus_version,
       (SELECT COUNT(*) FROM units u WHERE u.level_id = l.id) AS unit_count,
       (SELECT COUNT(*) FROM lessons le JOIN units u ON le.unit_id = u.id WHERE u.level_id = l.id) AS lesson_count
     FROM course_levels l WHERE l.course_id = ? ORDER BY l.level_number`,
  ).bind(course.id).all<{
    id: string;
    level_number: number;
    title_vi: string;
    syllabus_version: string;
    unit_count: number;
    lesson_count: number;
  }>();

  return {
    id: course.id,
    slug: course.slug,
    titleVi: course.title_vi,
    descriptionVi: course.description_vi,
    syllabusVersion: course.syllabus_version,
    levels: (levels.results ?? []).map((l) => ({
      id: l.id,
      levelNumber: l.level_number,
      titleVi: l.title_vi,
      syllabusVersion: l.syllabus_version,
      unitCount: l.unit_count,
      lessonCount: l.lesson_count,
    })),
  };
}

export async function addFavorite(d1: D1Database, userId: string, entryId: string): Promise<void> {
  await d1.prepare(
    'INSERT OR IGNORE INTO user_favorites (user_id, entry_id, created_at) VALUES (?, ?, ?)',
  ).bind(userId, entryId, new Date().toISOString()).run();
}

export async function removeFavorite(d1: D1Database, userId: string, entryId: string): Promise<void> {
  await d1.prepare('DELETE FROM user_favorites WHERE user_id = ? AND entry_id = ?')
    .bind(userId, entryId).run();
}

export async function listFavorites(
  d1: D1Database,
  userId: string,
  page: number,
  limit: number,
): Promise<Paginated<VocabularyEntry>> {
  const countRow = await d1.prepare(
    'SELECT COUNT(*) AS total FROM user_favorites WHERE user_id = ?',
  ).bind(userId).first<{ total: number }>();
  const rows = await d1.prepare(
    `SELECT ${SELECT_COLS}, 1 AS is_favorite
     FROM vocabulary v JOIN user_favorites f ON f.entry_id = v.id
     WHERE f.user_id = ?
     ORDER BY f.created_at DESC
     LIMIT ? OFFSET ?`,
  ).bind(userId, limit, (page - 1) * limit).all<VocabRow>();
  return {
    items: (rows.results ?? []).map(mapVocab),
    total: countRow?.total ?? 0,
    page,
    limit,
  };
}

export async function recordSearchHistory(
  d1: D1Database,
  userId: string,
  kind: 'dictionary' | 'vocabulary',
  query: string,
): Promise<void> {
  const trimmed = query.trim();
  if (!trimmed) return;
  await d1.prepare(
    'INSERT INTO search_history (id, user_id, kind, query, created_at) VALUES (?, ?, ?, ?, ?)',
  ).bind(crypto.randomUUID(), userId, kind, trimmed.slice(0, 80), new Date().toISOString()).run();
}

export async function listSearchHistory(
  d1: D1Database,
  userId: string,
  limit = 10,
): Promise<Array<{ id: string; kind: string; query: string; createdAt: string }>> {
  const rows = await d1.prepare(
    'SELECT id, kind, query, created_at FROM search_history WHERE user_id = ? ORDER BY created_at DESC LIMIT ?',
  ).bind(userId, limit).all<{ id: string; kind: string; query: string; created_at: string }>();
  return (rows.results ?? []).map((r) => ({
    id: r.id,
    kind: r.kind,
    query: r.query,
    createdAt: r.created_at,
  }));
}

export async function insertVocabulary(
  d1: D1Database,
  input: {
    simplified: string;
    traditional?: string;
    pinyin: string;
    vietnameseMeaning: string;
    partOfSpeech?: string;
    hskLevel?: number;
    topic?: string;
    exampleChinese?: string;
    examplePinyin?: string;
    exampleVietnamese?: string;
  },
): Promise<string> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const plain = normalizePinyinQuery(input.pinyin);
  await d1.prepare(
    `INSERT INTO vocabulary (id, simplified, traditional, pinyin, pinyin_plain, vietnamese_meaning,
      part_of_speech, hsk_level, syllabus_version, topic, example_chinese, example_pinyin,
      example_vietnamese, source, is_official, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, '3.0', ?, ?, ?, ?, 'self_authored', 0, ?, ?)`,
  ).bind(
    id, input.simplified, input.traditional ?? null, input.pinyin, plain,
    input.vietnameseMeaning, input.partOfSpeech ?? null, input.hskLevel ?? null,
    input.topic ?? null, input.exampleChinese ?? null, input.examplePinyin ?? null,
    input.exampleVietnamese ?? null, now, now,
  ).run();
  return id;
}
