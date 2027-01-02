import type { Hono } from 'hono';
import { objectSchema } from '../../shared/schemas';
import { success } from '../lib/errors';
import type { AppEnv } from '../types';

interface McqRow {
  id: string;
  prompt_zh: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d?: string;
  option_e?: string;
  option_f?: string;
  correct_option: string;
}

const submitSchema = objectSchema({
  answers: (value, path, issues) => {
    if (typeof value !== 'object' || value === null || Array.isArray(value) ||
        !Object.values(value).every((v) => typeof v === 'string' && /^[A-F]$/.test(v))) {
      issues.push({ path, message: 'Expected a map of question IDs to choices A–F.' });
      return {};
    }
    return value as Record<string, string>;
  },
});

async function loadOfficialQuestions(d1: D1Database): Promise<McqRow[]> {
  const mcq = await d1.prepare(
    `SELECT id, prompt_zh, option_a, option_b, option_c, correct_option
     FROM exam_questions WHERE source = 'official_hsk1_sample' ORDER BY id`,
  ).all<McqRow>();
  const matching = await d1.prepare(
    `SELECT id, prompt_zh, option_a, option_b, option_c, option_d, option_e, option_f, correct_option
     FROM exam_matching_questions WHERE source = 'official_hsk1_sample' ORDER BY id`,
  ).all<McqRow>();
  return [...(matching.results ?? []), ...(mcq.results ?? [])];
}

function toPublic(row: McqRow) {
  const options: Record<string, string> = { A: row.option_a, B: row.option_b, C: row.option_c };
  if (row.option_d) { options.D = row.option_d; options.E = row.option_e!; options.F = row.option_f!; }
  return { id: row.id, promptZh: row.prompt_zh, options };
}

export function registerExamRoutes(app: Hono<AppEnv>): void {
  app.get('/api/exams/official-hsk1', async (c) => {
    const questions = await loadOfficialQuestions(c.env.DB);
    // Correct answers stay server-side until submission.
    return c.json(success({
      items: questions.map(toPublic),
      source: 'HSK（一级）样卷 · 阅读第二部分与第四部分 (CLEC)',
    }));
  });

  app.post('/api/exams/official-hsk1/submit', async (c) => {
    const { answers } = submitSchema.parse(await c.req.json());
    const questions = await loadOfficialQuestions(c.env.DB);
    const details = questions.map((q) => ({
      questionId: q.id,
      correct: answers[q.id] === q.correct_option,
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
