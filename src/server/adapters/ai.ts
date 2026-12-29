export interface LearningAssistant {
  readonly available: boolean;
  readonly reason: string;
}

/**
 * Elysia assistant is disabled until an approved provider exists (§3.12, §17 #7).
 * Core learning works without AI; no simulated replies are ever produced.
 */
export const deterministicAssistant: LearningAssistant = {
  available: false,
  reason: 'Elysia chưa có nhà cung cấp được phê duyệt.',
};
