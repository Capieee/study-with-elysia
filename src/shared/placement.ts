import { objectSchema, type Schema } from './schemas';

export interface PlacementQuestion {
  id: string;
  level: number;
  prompt: string;
  options: string[];
}

export interface PlacementScore {
  recommendedLevel: number;
  correctCount: number;
  totalQuestions: number;
  disclaimer: string;
  createdAt: string;
}

interface ScoredQuestion extends PlacementQuestion {
  answer: number;
}

/** Self-authored placement items; correct answers stay server-side only. */
export const PLACEMENT_QUESTIONS: ScoredQuestion[] = [
  { id: 'p1', level: 1, prompt: '我 ___ 学生。', options: ['有', '是', '在', '不'], answer: 1 },
  { id: 'p2', level: 1, prompt: '你叫什么 ___？', options: ['名字', '书', '水', '饭'], answer: 0 },
  { id: 'p3', level: 2, prompt: '这是 ___ 书。', options: ['我', '我们', '我的', '你'], answer: 2 },
  { id: 'p4', level: 3, prompt: '他 ___ 说中文，说得很好。', options: ['要', '会', '想', '在'], answer: 1 },
  { id: 'p5', level: 4, prompt: '虽然天气很冷，___ 他还是去跑步了。', options: ['因为', '所以', '但是', '如果'], answer: 2 },
  { id: 'p6', level: 5, prompt: '只有努力学习，___ 能取得好成绩。', options: ['就', '都', '才', '也'], answer: 2 },
];

export function publicPlacementQuestions(): PlacementQuestion[] {
  return PLACEMENT_QUESTIONS.map(({ answer: _answer, ...q }) => q);
}

export function scorePlacement(answers: number[]): PlacementScore {
  const correctCount = PLACEMENT_QUESTIONS.reduce(
    (sum, q, i) => sum + (answers[i] === q.answer ? 1 : 0),
    0,
  );
  return {
    recommendedLevel: Math.min(6, Math.max(1, correctCount)),
    correctCount,
    totalQuestions: PLACEMENT_QUESTIONS.length,
    disclaimer: 'Kết quả tự đánh giá sơ bộ (tự biên), không phải đề thi HSK chính thức; chưa phủ HSK 7–9.',
    createdAt: new Date().toISOString(),
  };
}

export const placementSubmitSchema: Schema<{ answers: number[] }> = objectSchema<{ answers: number[] }>({
  answers: (value, path, issues) => {
    if (!Array.isArray(value) || value.length !== PLACEMENT_QUESTIONS.length ||
        !value.every((v) => Number.isInteger(v) && v >= 0 && v <= 3)) {
      issues.push({ path, message: `Expected ${PLACEMENT_QUESTIONS.length} choice indices (0–3).` });
      return [];
    }
    return value as number[];
  },
});
