import type { Hono } from 'hono';
import { objectSchema } from '../../shared/schemas';
import { AppError, success } from '../lib/errors';
import type { AppEnv } from '../types';

interface QuestionRow {
  id: string;
  prompt_zh: string;
  option_a: string;
  option_b: string;
  option_c: string;
  correct_option: 'A' | 'B' | 'C';
}

const submitSchema = objectSchema({
  answers: (value, path, issues) => {
    if (!Array.isArray(value) || value.length !== 5 || !value.every((v) => ['A', 'B', 'C'].includes(String(v)))) {
      issues.push({ path, message: 'Expected 5 choices (A–C).' });
      return [];
    }
    return value as Array<'A' | 'B' | 'C'>;
  },
});

export function registerExamRoutes(app: Hono<AppEnv>): void {
  app.get('/api/exams/official-hsk1', async (c) => {
    const rows = await c.env.DB.prepare(
      `SELECT id, prompt_zh, option_a, option_b, option_c, correct_option
       FROM exam_questions WHERE source = 'official_hsk1_sample' ORDER BY id`,
    ).all<QuestionRow>();
    // Correct answers stay server-side until submission (never leak before scoring).
    return c.json(success({
      items: (rows.results ?? []).map(({ correct_option: _c, ...q }) => q),
      source: 'HSK（一级）样卷 · 阅读第四部分 (CLEC)',
    }));
  });

  app.post('/api/exams/official-hsk1/submit', async (c) => {
    const { answers } = submitSchema.parse(await c.req.json());
    const rows = await c.env.DB.prepare(
      `SELECT id, prompt_zh, correct_option FROM exam_questions
       WHERE source = 'official_hsk1_sample' ORDER BY id`,
    ).all<{ id: string; prompt_zh: string; correct_option: 'A' | 'B' | 'C' }>();
    const questions = rows.results ?? [];
    if (questions.length !== answers.length) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Số đáp án không khớp số câu hỏi.');
    }
    const details = questions.map((q, i) => ({
      questionId: q.id,
      correct: answers[i] === q.correct_option,
      correctOption: q.correct_option,
    }));
    const correctCount = details.filter((d) => d.correct).length;
    await c.env.DB.prepare(
      `INSERT INTO exam_attempts (id, user_id, correct_count, total_questions, answers_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).bind(crypto.randomUUID(), c.get('session').user.id, correctCount, questions.length,
      JSON.stringify(answers), new Date().toISOString()).run();
    return c.json(success({ correctCount, totalQuestions: questions.length, details }), 201);
  });
}
