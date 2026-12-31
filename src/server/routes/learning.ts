import type { Hono } from 'hono';
import { dictionaryQuerySchema } from '../../shared/content';
import { objectSchema, requiredString, optionalInt } from '../../shared/schemas';
import {
  placementSubmitSchema,
  publicPlacementQuestions,
  scorePlacement,
} from '../../shared/placement';
import { AppError, success } from '../lib/errors';
import { requireRole } from '../middleware/auth';
import type { AppEnv } from '../types';

interface GrammarRow {
  id: string;
  title: string;
  pinyin: string | null;
  structure: string;
  usage_vi: string;
  hsk_level: number | null;
  syllabus_version: string;
  category: string | null;
  common_mistakes_vi: string | null;
  comparison_vi: string | null;
  source: string;
  is_official: number;
  is_bookmarked?: number;
}

function mapGrammar(row: GrammarRow) {
  return {
    id: row.id,
    title: row.title,
    pinyin: row.pinyin,
    structure: row.structure,
    usageVi: row.usage_vi,
    hskLevel: row.hsk_level,
    syllabusVersion: row.syllabus_version,
    category: row.category,
    commonMistakesVi: row.common_mistakes_vi,
    comparisonVi: row.comparison_vi,
    source: row.source,
    isOfficial: row.is_official === 1,
    ...(row.is_bookmarked === undefined ? {} : { isBookmarked: row.is_bookmarked === 1 }),
  };
}

const createGrammarSchema = objectSchema({
  title: requiredString(1, 120),
  pinyin: requiredString(1, 120),
  structure: requiredString(1, 160),
  usageVi: requiredString(1, 500),
  hskLevel: optionalInt(1, 9),
  category: requiredString(1, 80),
  commonMistakesVi: requiredString(1, 500),
  comparisonVi: requiredString(1, 500),
});

export function registerLearningRoutes(app: Hono<AppEnv>): void {
  app.get('/api/grammar', async (c) => {
    const q = dictionaryQuerySchema.parse(c.req.query());
    const userId = c.get('session').user.id;
    const conds: string[] = [];
    const params: (string | number)[] = [];
    if (q.q) {
      conds.push('(g.title LIKE ? COLLATE NOCASE OR g.structure LIKE ? COLLATE NOCASE OR g.usage_vi LIKE ? COLLATE NOCASE)');
      const like = `%${q.q.replace(/[\\%_]/g, '\\$&')}%`;
      params.push(like, like, like);
    }
    if (q.hskLevel !== undefined) {
      conds.push('g.hsk_level = ?');
      params.push(q.hskLevel);
    }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const count = await c.env.DB.prepare(`SELECT COUNT(*) AS total FROM grammar g ${where}`)
      .bind(...params).first<{ total: number }>();
    const rows = await c.env.DB.prepare(
      `SELECT g.*, CASE WHEN b.grammar_id IS NULL THEN 0 ELSE 1 END AS is_bookmarked
       FROM grammar g LEFT JOIN grammar_favorites b ON b.grammar_id = g.id AND b.user_id = ?
       ${where} ORDER BY g.hsk_level, g.title LIMIT ? OFFSET ?`,
    ).bind(userId, ...params, q.limit, (q.page - 1) * q.limit).all<GrammarRow>();

    return c.json(success({
      items: (rows.results ?? []).map(mapGrammar),
      total: count?.total ?? 0,
      page: q.page,
      limit: q.limit,
    }));
  });

  app.get('/api/grammar/:id', async (c) => {
    const userId = c.get('session').user.id;
    const row = await c.env.DB.prepare(
      `SELECT g.*, CASE WHEN b.grammar_id IS NULL THEN 0 ELSE 1 END AS is_bookmarked
       FROM grammar g LEFT JOIN grammar_favorites b ON b.grammar_id = g.id AND b.user_id = ?
       WHERE g.id = ? LIMIT 1`,
    ).bind(userId, c.req.param('id')).first<GrammarRow>();
    if (!row) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy chủ điểm ngữ pháp.');
    const examples = await c.env.DB.prepare(
      'SELECT chinese, pinyin, vietnamese FROM grammar_examples WHERE grammar_id = ? ORDER BY id',
    ).bind(row.id).all<{ chinese: string; pinyin: string; vietnamese: string }>();
    return c.json(success({ ...mapGrammar(row), examples: examples.results ?? [] }));
  });

  app.post('/api/grammar', requireRole('admin'), async (c) => {
    const input = createGrammarSchema.parse(await c.req.json());
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await c.env.DB.prepare(
      `INSERT INTO grammar (id, title, pinyin, structure, usage_vi, hsk_level, syllabus_version,
        category, common_mistakes_vi, comparison_vi, source, is_official, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, '3.0', ?, ?, ?, 'self_authored', 0, ?, ?)`,
    ).bind(id, input.title, input.pinyin, input.structure, input.usageVi, input.hskLevel ?? null,
      input.category, input.commonMistakesVi, input.comparisonVi, now, now).run();
    return c.json(success({ id }), 201);
  });

  app.post('/api/grammar/:id/bookmark', async (c) => {
    await c.env.DB.prepare(
      'INSERT OR IGNORE INTO grammar_favorites (user_id, grammar_id, created_at) VALUES (?, ?, ?)',
    ).bind(c.get('session').user.id, c.req.param('id'), new Date().toISOString()).run();
    return c.json(success({ bookmarked: true }));
  });

  app.delete('/api/grammar/:id/bookmark', async (c) => {
    await c.env.DB.prepare('DELETE FROM grammar_favorites WHERE user_id = ? AND grammar_id = ?')
      .bind(c.get('session').user.id, c.req.param('id')).run();
    return c.json(success({ bookmarked: false }));
  });

  app.get('/api/lessons/:id', async (c) => {
    const lesson = await c.env.DB.prepare(
      `SELECT le.id, le.title_vi, le.objectives_json, le.status, u.title_vi AS unit_title, lv.title_vi AS level_title
       FROM lessons le JOIN units u ON le.unit_id = u.id
       JOIN course_levels lv ON u.level_id = lv.id WHERE le.id = ? LIMIT 1`,
    ).bind(c.req.param('id')).first<{
      id: string; title_vi: string; objectives_json: string; status: string;
      unit_title: string; level_title: string;
    }>();
    if (!lesson) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy bài học.');
    const vocab = await c.env.DB.prepare(
      `SELECT v.id, v.simplified, v.pinyin, v.vietnamese_meaning
       FROM lesson_vocabulary lv JOIN vocabulary v ON v.id = lv.vocabulary_id
       WHERE lv.lesson_id = ? ORDER BY lv.sort_order`,
    ).bind(lesson.id).all<{ id: string; simplified: string; pinyin: string; vietnamese_meaning: string }>();
    const grammar = await c.env.DB.prepare(
      `SELECT g.id, g.title, g.pinyin, g.structure
       FROM lesson_grammar lg JOIN grammar g ON g.id = lg.grammar_id
       WHERE lg.lesson_id = ? ORDER BY lg.sort_order`,
    ).bind(lesson.id).all<{ id: string; title: string; pinyin: string | null; structure: string }>();
    return c.json(success({
      id: lesson.id,
      titleVi: lesson.title_vi,
      objectives: JSON.parse(lesson.objectives_json) as string[],
      status: lesson.status,
      unitTitle: lesson.unit_title,
      levelTitle: lesson.level_title,
      vocabulary: (vocab.results ?? []).map((v) => ({
        id: v.id, simplified: v.simplified, pinyin: v.pinyin, vietnameseMeaning: v.vietnamese_meaning,
      })),
      grammar: grammar.results ?? [],
    }));
  });

  app.get('/api/placement/questions', (c) => c.json(success({ items: publicPlacementQuestions() })));

  app.post('/api/placement/submit', async (c) => {
    const { answers } = placementSubmitSchema.parse(await c.req.json());
    const score = scorePlacement(answers);
    await c.env.DB.prepare(
      `INSERT INTO placement_attempts (id, user_id, recommended_level, correct_count, total_questions, answers_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).bind(crypto.randomUUID(), c.get('session').user.id, score.recommendedLevel,
      score.correctCount, score.totalQuestions, JSON.stringify(answers), score.createdAt).run();
    return c.json(success(score), 201);
  });

  app.get('/api/placement/latest', async (c) => {
    const row = await c.env.DB.prepare(
      `SELECT recommended_level, correct_count, total_questions, created_at
       FROM placement_attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`,
    ).bind(c.get('session').user.id).first<{
      recommended_level: number; correct_count: number; total_questions: number; created_at: string;
    }>();
    return c.json(success(row ? {
      recommendedLevel: row.recommended_level,
      correctCount: row.correct_count,
      totalQuestions: row.total_questions,
      disclaimer: 'Kết quả tự đánh giá sơ bộ (tự biên), không phải đề thi HSK chính thức; chưa phủ HSK 7–9.',
      createdAt: row.created_at,
    } : null));
  });
}
