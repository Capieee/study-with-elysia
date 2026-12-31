import type { Hono } from 'hono';
import { objectSchema, optionalInt, requiredString } from '../../shared/schemas';
import { AppError, success } from '../lib/errors';
import { scheduleReview } from '../srs/scheduler';
import type { AppEnv } from '../types';

const createDeckSchema = objectSchema({
  name: requiredString(1, 80),
  hskLevel: optionalInt(1, 9),
});
const reviewSchema = objectSchema({
  rating: (value, path, issues) => {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 4) {
      issues.push({ path, message: 'Expected rating 1–4.' });
      return 1;
    }
    return value;
  },
});

interface CardJoinRow {
  id: string;
  vocabulary_id: string;
  simplified: string;
  pinyin: string;
  vietnamese_meaning: string | null;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  due_at: string;
}

export function registerFlashcardRoutes(app: Hono<AppEnv>): void {
  app.get('/api/flashcards/decks', async (c) => {
    const rows = await c.env.DB.prepare(
      `SELECT d.id, d.name, d.hsk_level, d.created_at,
         (SELECT COUNT(*) FROM flashcards fc WHERE fc.deck_id = d.id) AS card_count,
         (SELECT COUNT(*) FROM flashcards fc WHERE fc.deck_id = d.id AND fc.due_at <= ?) AS due_count
       FROM flashcard_decks d WHERE d.user_id = ? ORDER BY d.created_at DESC`,
    ).bind(new Date().toISOString(), c.get('session').user.id).all<{
      id: string; name: string; hsk_level: number | null; created_at: string;
      card_count: number; due_count: number;
    }>();
    return c.json(success({ items: rows.results ?? [] }));
  });

  app.post('/api/flashcards/decks', async (c) => {
    const input = createDeckSchema.parse(await c.req.json());
    const userId = c.get('session').user.id;
    const now = new Date().toISOString();
    const deckId = crypto.randomUUID();
    const words = await c.env.DB.prepare(
      `SELECT id FROM vocabulary WHERE source = 'official_hsk3_syllabus' AND (? IS NULL OR hsk_level = ?)
       ORDER BY hsk_level, simplified LIMIT 20`,
    ).bind(input.hskLevel ?? null, input.hskLevel ?? null).all<{ id: string }>();
    if ((words.results ?? []).length === 0) {
      throw new AppError(404, 'NO_VOCABULARY', 'Không có từ vựng chính thức phù hợp để tạo bộ thẻ.');
    }
    await c.env.DB.prepare(
      'INSERT INTO flashcard_decks (id, user_id, name, hsk_level, created_at) VALUES (?, ?, ?, ?, ?)',
    ).bind(deckId, userId, input.name, input.hskLevel ?? null, now).run();
    const insertCards = c.env.DB.prepare(
      `INSERT OR IGNORE INTO flashcards (id, deck_id, vocabulary_id, ease_factor, interval_days, repetitions, due_at, created_at, updated_at)
       VALUES (?, ?, ?, 2.5, 0, 0, ?, ?, ?)`,
    );
    for (const w of words.results ?? []) {
      await insertCards.bind(crypto.randomUUID(), deckId, w.id, now, now, now).run();
    }
    return c.json(success({ id: deckId, cardCount: (words.results ?? []).length }), 201);
  });

  app.get('/api/flashcards/due', async (c) => {
    const deckId = c.req.query('deckId');
    const now = new Date().toISOString();
    const rows = await c.env.DB.prepare(
      `SELECT fc.id, fc.vocabulary_id, v.simplified, v.pinyin, v.vietnamese_meaning,
              fc.ease_factor, fc.interval_days, fc.repetitions, fc.due_at
       FROM flashcards fc JOIN flashcard_decks d ON d.id = fc.deck_id
       JOIN vocabulary v ON v.id = fc.vocabulary_id
       WHERE d.user_id = ? AND fc.due_at <= ? AND (? IS NULL OR fc.deck_id = ?)
       ORDER BY fc.due_at LIMIT 20`,
    ).bind(c.get('session').user.id, now, deckId ?? null, deckId ?? null).all<CardJoinRow>();
    return c.json(success({ items: rows.results ?? [] }));
  });

  app.post('/api/flashcards/:id/review', async (c) => {
    const { rating } = reviewSchema.parse(await c.req.json());
    const userId = c.get('session').user.id;
    const now = new Date();
    const card = await c.env.DB.prepare(
      `SELECT fc.id, fc.ease_factor, fc.interval_days, fc.repetitions
       FROM flashcards fc JOIN flashcard_decks d ON d.id = fc.deck_id
       WHERE fc.id = ? AND d.user_id = ? LIMIT 1`,
    ).bind(c.req.param('id'), userId).first<{
      id: string; ease_factor: number; interval_days: number; repetitions: number;
    }>();
    if (!card) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy thẻ của bạn.');

    const next = scheduleReview({
      easeFactor: card.ease_factor,
      intervalDays: card.interval_days,
      repetitions: card.repetitions,
    }, rating, now);
    const timestamp = now.toISOString();
    await c.env.DB.prepare(
      `UPDATE flashcards SET ease_factor = ?, interval_days = ?, repetitions = ?, due_at = ?,
        last_reviewed_at = ?, updated_at = ? WHERE id = ?`,
    ).bind(next.easeFactor, next.intervalDays, next.repetitions, next.dueAt, timestamp, timestamp, card.id).run();
    await c.env.DB.prepare(
      'INSERT INTO review_logs (id, user_id, flashcard_id, rating, reviewed_at) VALUES (?, ?, ?, ?, ?)',
    ).bind(crypto.randomUUID(), userId, card.id, rating, timestamp).run();
    return c.json(success(next));
  });

  app.get('/api/flashcards/stats', async (c) => {
    const userId = c.get('session').user.id;
    const total = await c.env.DB.prepare(
      'SELECT COUNT(*) AS n FROM review_logs WHERE user_id = ?',
    ).bind(userId).first<{ n: number }>();
    const passed = await c.env.DB.prepare(
      'SELECT COUNT(*) AS n FROM review_logs WHERE user_id = ? AND rating >= 3',
    ).bind(userId).first<{ n: number }>();
    const due = await c.env.DB.prepare(
      `SELECT COUNT(*) AS n FROM flashcards fc JOIN flashcard_decks d ON d.id = fc.deck_id
       WHERE d.user_id = ? AND fc.due_at <= ?`,
    ).bind(userId, new Date().toISOString()).first<{ n: number }>();
    // Retention = share of reviews rated Good/Easy (>=3) out of all persisted reviews.
    return c.json(success({
      totalReviews: total?.n ?? 0,
      retentionPercent: total?.n ? Math.round(((passed?.n ?? 0) / total.n) * 100) : null,
      dueNow: due?.n ?? 0,
      definition: 'Retention = tỷ lệ lượt ôn xếp Good/Easy (3–4) trên tổng lượt ôn đã lưu.',
    }));
  });
}
