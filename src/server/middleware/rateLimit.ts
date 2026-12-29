import { createMiddleware } from 'hono/factory';
import { failure } from '../lib/errors';

export interface RateLimitOptions {
  capacity: number;
  refillPerSecond: number;
  now?: () => number;
}

export interface RateLimitBucket {
  tokens: number;
  updatedAt: number;
}

export class TokenBucketLimiter {
  private readonly buckets = new Map<string, RateLimitBucket>();

  constructor(
    private readonly options: RateLimitOptions,
    private readonly now: () => number = options.now ?? (() => Date.now() / 1000),
  ) {}

  consume(key: string): { allowed: boolean; retryAfter: number } {
    const current = this.now();
    const bucket = this.buckets.get(key) ?? {
      tokens: this.options.capacity,
      updatedAt: current,
    };
    const elapsed = Math.max(0, current - bucket.updatedAt);
    const tokens = Math.min(
      this.options.capacity,
      bucket.tokens + elapsed * this.options.refillPerSecond,
    );

    if (tokens >= 1) {
      this.buckets.set(key, { tokens: tokens - 1, updatedAt: current });
      return { allowed: true, retryAfter: 0 };
    }

    this.buckets.set(key, { tokens, updatedAt: current });
    const retryAfter = Math.max(1, Math.ceil((1 - tokens) / this.options.refillPerSecond));
    return { allowed: false, retryAfter };
  }

  prune(): void {
    const cutoff = this.now() - 3600;
    for (const [key, bucket] of this.buckets) {
      if (bucket.updatedAt < cutoff) this.buckets.delete(key);
    }
  }
}

export function rateLimitMiddleware(limiter: TokenBucketLimiter) {
  return createMiddleware(async (c, next) => {
    const ip = c.req.header('cf-connecting-ip') ?? 'unknown';
    const result = limiter.consume(ip);
    if (!result.allowed) {
      c.header('Retry-After', String(result.retryAfter));
      return c.json(
        failure('RATE_LIMITED', 'Quá nhiều yêu cầu. Vui lòng thử lại sau.'),
        429,
      );
    }
    await next();
  });
}
