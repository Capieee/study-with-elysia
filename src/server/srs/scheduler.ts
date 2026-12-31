/** SM-2 variant computed strictly server-side; every review is persisted. */
export interface CardState {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
}

export interface ReviewResult extends CardState {
  dueAt: string;
}

/** 1 = Again, 2 = Hard, 3 = Good, 4 = Easy */
export function scheduleReview(state: CardState, rating: number, now: Date = new Date()): ReviewResult {
  let { easeFactor, intervalDays, repetitions } = state;
  if (rating === 1) {
    repetitions = 0;
    intervalDays = 0;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  } else {
    repetitions += 1;
    if (repetitions === 1) intervalDays = rating === 4 ? 4 : 1;
    else if (repetitions === 2) intervalDays = 6;
    else intervalDays = Math.max(1, Math.round(intervalDays * easeFactor));
    if (rating === 2) intervalDays = Math.max(1, Math.round(intervalDays * 0.8));
    if (rating === 4) intervalDays = Math.max(1, Math.round(intervalDays * 1.3));
    easeFactor = Math.max(1.3, easeFactor + (0.1 - (5 - rating) * (0.08 + (5 - rating) * 0.02)));
  }
  const due = new Date(now.getTime() + intervalDays * 86400000);
  return {
    easeFactor: Math.round(easeFactor * 100) / 100,
    intervalDays,
    repetitions,
    dueAt: due.toISOString(),
  };
}
