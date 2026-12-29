import { describe, expect, it } from 'vitest';
import { profilePatchSchema, sessionRequestSchema } from '../../src/shared/contracts';

describe('shared validation schemas', () => {
  it('accepts an empty session request', () => {
    expect(sessionRequestSchema.parse({})).toEqual({});
  });

  it('strips unknown fields such as a client-supplied role', () => {
    const parsed = sessionRequestSchema.parse({ displayName: 'An', role: 'admin' });
    expect(parsed).toEqual({ displayName: 'An' });
  });

  it('rejects empty profile patches', () => {
    expect(() => profilePatchSchema.parse({})).toThrow();
  });

  it('rejects out-of-range daily goals', () => {
    expect(() => profilePatchSchema.parse({ dailyGoalMinutes: 1 })).toThrow();
    expect(() => profilePatchSchema.parse({ dailyGoalMinutes: 500 })).toThrow();
    expect(profilePatchSchema.parse({ dailyGoalMinutes: 30 }).dailyGoalMinutes).toBe(30);
  });
});
