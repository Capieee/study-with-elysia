import { describe, expect, it } from 'vitest';
import { TokenBucketLimiter } from '../../src/server/middleware/rateLimit';

describe('TokenBucketLimiter', () => {
  it('allows up to capacity then blocks with a retry-after estimate', () => {
    let clock = 100;
    const limiter = new TokenBucketLimiter(
      { capacity: 2, refillPerSecond: 0.5 },
      () => clock,
    );

    expect(limiter.consume('1.2.3.4')).toEqual({ allowed: true, retryAfter: 0 });
    expect(limiter.consume('1.2.3.4')).toEqual({ allowed: true, retryAfter: 0 });
    const blocked = limiter.consume('1.2.3.4');
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfter).toBe(2);

    clock += 2;
    expect(limiter.consume('1.2.3.4').allowed).toBe(true);
  });

  it('tracks keys independently', () => {
    const limiter = new TokenBucketLimiter({ capacity: 1, refillPerSecond: 1 }, () => 0);
    expect(limiter.consume('ip-a').allowed).toBe(true);
    expect(limiter.consume('ip-b').allowed).toBe(true);
    expect(limiter.consume('ip-a').allowed).toBe(false);
  });
});
