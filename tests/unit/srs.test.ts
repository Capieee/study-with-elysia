import { describe, expect, it } from 'vitest';
import { scheduleReview } from '../../src/server/srs/scheduler';

describe('SM-2 server scheduler', () => {
  const now = new Date('2026-12-31T00:00:00.000Z');
  const initial = { easeFactor: 2.5, intervalDays: 0, repetitions: 0 };

  it('resets on Again (1) with due date today', () => {
    const r = scheduleReview({ easeFactor: 2.5, intervalDays: 6, repetitions: 2 }, 1, now);
    expect(r).toMatchObject({ intervalDays: 0, repetitions: 0, easeFactor: 2.3, dueAt: now.toISOString() });
  });

  it('schedules 1 day then 6 days on Good (3)', () => {
    const first = scheduleReview(initial, 3, now);
    expect(first.intervalDays).toBe(1);
    expect(first.dueAt).toBe('2027-01-01T00:00:00.000Z');
    const second = scheduleReview(first, 3, now);
    expect(second.intervalDays).toBe(6);
  });

  it('extends interval on Easy (4) and clamps ease factor', () => {
    const easy = scheduleReview(initial, 4, now);
    expect(easy.intervalDays).toBeGreaterThan(1);
    expect(easy.easeFactor).toBe(2.5); // SM-2: rating 4 gives delta 0
    const repeated = scheduleReview({ easeFactor: 1.3, intervalDays: 30, repetitions: 5 }, 1, now);
    expect(repeated.easeFactor).toBe(1.3);
  });
});
