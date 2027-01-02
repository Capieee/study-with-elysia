import type { Hono } from 'hono';
import { success } from '../lib/errors';
import type { AppEnv } from '../types';

/** Every metric is computed from persisted rows; no fabricated progress or streaks. */
export function registerDashboardRoutes(app: Hono<AppEnv>): void {
  app.get('/api/dashboard', async (c) => {
    const userId = c.get('session').user.id;
    const now = new Date().toISOString();

    const [reviews, retention, due, words, favorites, recent] = await Promise.all([
      c.env.DB.prepare('SELECT COUNT(*) AS n FROM review_logs WHERE user_id = ?').bind(userId).first<{ n: number }>(),
      c.env.DB.prepare('SELECT COUNT(*) AS n FROM review_logs WHERE user_id = ? AND rating >= 3').bind(userId).first<{ n: number }>(),
      c.env.DB.prepare(
        `SELECT COUNT(*) AS n FROM flashcards fc JOIN flashcard_decks d ON d.id = fc.deck_id
         WHERE d.user_id = ? AND fc.due_at <= ?`,
      ).bind(userId, now).first<{ n: number }>(),
      c.env.DB.prepare(
        `SELECT COUNT(DISTINCT fc.vocabulary_id) AS n FROM review_logs r
         JOIN flashcards fc ON fc.id = r.flashcard_id WHERE r.user_id = ?`,
      ).bind(userId).first<{ n: number }>(),
      c.env.DB.prepare('SELECT COUNT(*) AS n FROM user_favorites WHERE user_id = ?').bind(userId).first<{ n: number }>(),
      c.env.DB.prepare(
        `SELECT r.rating, r.reviewed_at, v.simplified, v.pinyin
         FROM review_logs r JOIN flashcards fc ON fc.id = r.flashcard_id
         JOIN vocabulary v ON v.id = fc.vocabulary_id
         WHERE r.user_id = ? ORDER BY r.reviewed_at DESC LIMIT 5`,
      ).bind(userId).all<{ rating: number; reviewed_at: string; simplified: string; pinyin: string }>(),
    ]);

    const totalReviews = reviews?.n ?? 0;
    return c.json(success({
      metrics: {
        totalReviews,
        dueNow: due?.n ?? 0,
        retentionPercent: totalReviews ? Math.round(((retention?.n ?? 0) / totalReviews) * 100) : null,
        reviewedWords: words?.n ?? 0,
        favoritesCount: favorites?.n ?? 0,
      },
      recentReviews: (recent.results ?? []).map((r) => ({
        rating: r.rating,
        reviewedAt: r.reviewed_at,
        simplified: r.simplified,
        pinyin: r.pinyin,
      })),
      definitions: {
        totalReviews: 'Tổng lượt ôn thẻ đã ghi nhận trong lịch sử.',
        dueNow: 'Số thẻ đến hạn ôn tại thời điểm yêu cầu.',
        retentionPercent: 'Tỷ lệ lượt ôn xếp Tốt/Dễ (3–4) trên tổng lượt ôn.',
        reviewedWords: 'Số từ tiếng Trung khác nhau đã được ôn ít nhất một lần.',
        favoritesCount: 'Số từ đã lưu yêu thích.',
      },
    }));
  });
}
