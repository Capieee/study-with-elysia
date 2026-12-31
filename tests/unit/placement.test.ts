import { describe, expect, it } from 'vitest';
import {
  PLACEMENT_QUESTIONS,
  placementSubmitSchema,
  publicPlacementQuestions,
  scorePlacement,
} from '../../src/shared/placement';

describe('placement assessment', () => {
  it('never exposes correct answers in public questions', () => {
    const items = publicPlacementQuestions();
    expect(items).toHaveLength(PLACEMENT_QUESTIONS.length);
    for (const item of items) expect('answer' in item).toBe(false);
  });

  it('scores server-side and recommends HSK 1 for beginners, HSK 6 for full score', () => {
    expect(scorePlacement([3, 3, 0, 3, 0, 0]).recommendedLevel).toBe(1);
    const answers = PLACEMENT_QUESTIONS.map((q) => q.answer);
    expect(scorePlacement(answers)).toMatchObject({
      correctCount: 6,
      totalQuestions: 6,
      recommendedLevel: 6,
    });
  });

  it('rejects malformed answer arrays', () => {
    expect(() => placementSubmitSchema.parse({ answers: [0, 1] })).toThrow();
    expect(() => placementSubmitSchema.parse({ answers: [0, 0, 0, 0, 0, 9] })).toThrow();
  });
});
