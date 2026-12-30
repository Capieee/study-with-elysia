import { beforeEach, describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import { createApp } from '../../src/server/app';
import { createAuthMiddleware, requireRole } from '../../src/server/middleware/auth';
import { failure } from '../../src/server/lib/errors';
import { TokenBucketLimiter } from '../../src/server/middleware/rateLimit';
import type { Env } from '../../src/server/env';
import type { AppEnv } from '../../src/server/types';
import { MemoryUserRepository } from '../helpers/memoryRepository';
import { createTestTokenFixture, TEST_PROJECT_ID, type TestTokenFixture } from '../helpers/tokenFixtures';

const env = {
  FIREBASE_PROJECT_ID: TEST_PROJECT_ID,
  FIREBASE_WEB_API_KEY: 'public-web-key',
  FIREBASE_AUTH_DOMAIN: 'test-project.firebaseapp.com',
  FIREBASE_APP_ID: '1:123456:web:abcdef',
} as Env;

const readJson = async <T>(response: Response): Promise<T> =>
  (await response.json()) as T;

describe('Phase 1 API integration', () => {
  let repo: MemoryUserRepository;
  let fixture: TestTokenFixture;
  let app: Hono<AppEnv>;
  let validToken: string;

  beforeEach(async () => {
    repo = new MemoryUserRepository();
    fixture = await createTestTokenFixture();
    validToken = await fixture.signToken({ uid: 'uid-1', email: 'student@example.com' });
    const verifyToken = async (token: string) => {
      if (token !== validToken) return null;
      return { uid: 'uid-1', email: 'student@example.com', emailVerified: true };
    };
    const limiter = new TokenBucketLimiter({ capacity: 100, refillPerSecond: 10 });
    app = createApp({
      repo,
      verifyToken,
      limiter,
      authMiddleware: createAuthMiddleware(verifyToken, repo),
    });
  });

  it('exposes health and public config with security headers', async () => {
    const health = await app.request('/api/health', {}, env);
    expect(health.status).toBe(200);
    expect(await health.json()).toMatchObject({ data: { status: 'ok' } });
    expect(health.headers.get('x-content-type-options')).toBe('nosniff');
    expect(health.headers.get('x-frame-options')).toBe('DENY');
    expect(health.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");

    const config = await app.request('/api/config', {}, env);
    expect(config.status).toBe(200);
    expect(await config.json()).toEqual({
      data: {
        firebase: {
          apiKey: 'public-web-key',
          authDomain: 'test-project.firebaseapp.com',
          projectId: TEST_PROJECT_ID,
          appId: '1:123456:web:abcdef',
        },
        emailResetEnabled: false,
        aiAvailable: false,
      },
    });
  });

  it('rejects unauthenticated and invalid-token access to /api/me', async () => {
    const missing = await app.request('/api/me', {}, env);
    expect(missing.status).toBe(401);
    expect(await missing.json()).toMatchObject({ error: { code: 'UNAUTHENTICATED' } });

    const invalid = await app.request('/api/me', {
      headers: { Authorization: 'Bearer forged-token' },
    }, env);
    expect(invalid.status).toBe(401);

    const unprovisioned = await app.request('/api/me', {
      headers: { Authorization: `Bearer ${validToken}` },
    }, env);
    expect(unprovisioned.status).toBe(401);
  });

  it('provisions a user on first session, reuses it on second session, and persists profile updates', async () => {
    const first = await app.request('/api/auth/session', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${validToken}`,
        'Content-Type': 'application/json',
        'cf-connecting-ip': '203.0.113.10',
      },
      body: JSON.stringify({ displayName: 'Lan Anh', role: 'admin' }),
    }, env);
    expect(first.status).toBe(201);
    const firstBody = await readJson<{
      data: { user: { id: string }; profile: { dailyGoalMinutes: number } };
    }>(first);
    expect(firstBody.data.user).toMatchObject({
      email: 'student@example.com',
      displayName: 'Lan Anh',
      role: 'student',
      status: 'active',
    });
    expect(firstBody.data.profile.dailyGoalMinutes).toBe(15);
    expect(repo.events.map((e) => e.eventType)).toEqual(['register']);
    expect(repo.events[0].userId).toBe(firstBody.data.user.id);

    const second = await app.request('/api/auth/session', {
      method: 'POST',
      headers: { Authorization: `Bearer ${validToken}` },
    }, env);
    expect(second.status).toBe(200);
    const secondBody = await readJson<{ data: { user: { id: string } } }>(second);
    expect(secondBody.data.user.id).toBe(firstBody.data.user.id);
    expect(repo.events.map((e) => e.eventType)).toEqual(['register', 'sign_in']);

    const me = await app.request('/api/me', {
      headers: { Authorization: `Bearer ${validToken}` },
    }, env);
    expect(me.status).toBe(200);

    const patch = await app.request('/api/me/profile', {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${validToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ dailyGoalMinutes: 30, timezone: 'Asia/Shanghai' }),
    }, env);
    expect(patch.status).toBe(200);
    expect(await readJson<{ data: unknown }>(patch)).toMatchObject({
      data: {
        profile: { dailyGoalMinutes: 30 },
        user: { timezone: 'Asia/Shanghai' },
      },
    });

    const invalidPatch = await app.request('/api/me/profile', {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${validToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ dailyGoalMinutes: 999 }),
    }, env);
    expect(invalidPatch.status).toBe(400);
    expect((await readJson<{ error: { code: string } }>(invalidPatch)).error.code)
      .toBe('VALIDATION_ERROR');
  });

  it('denies suspended users with 403', async () => {
    const created = await app.request('/api/auth/session', {
      method: 'POST',
      headers: { Authorization: `Bearer ${validToken}` },
    }, env);
    const userId = (await readJson<{ data: { user: { id: string } } }>(created)).data.user.id;
    repo.setStatus(userId, 'suspended');

    const me = await app.request('/api/me', {
      headers: { Authorization: `Bearer ${validToken}` },
    }, env);
    expect(me.status).toBe(403);
    expect((await readJson<{ error: { code: string } }>(me)).error.code)
      .toBe('ACCOUNT_SUSPENDED');
  });

  it('returns structured 404 and 429 responses', async () => {
    const notFound = await app.request('/api/does-not-exist', {}, env);
    expect(notFound.status).toBe(404);
    expect((await readJson<{ error: { code: string } }>(notFound)).error.code)
      .toBe('NOT_FOUND');

    const limitedApp = createApp({
      repo,
      verifyToken: async () => null,
      limiter: new TokenBucketLimiter({ capacity: 1, refillPerSecond: 0.01 }, () => 1000),
      authMiddleware: createAuthMiddleware(async () => null, repo),
    });
    const first = await limitedApp.request('/api/auth/session', {
      method: 'POST',
      headers: { 'cf-connecting-ip': '198.51.100.5' },
    }, env);
    expect(first.status).toBe(401);
    const second = await limitedApp.request('/api/auth/session', {
      method: 'POST',
      headers: { 'cf-connecting-ip': '198.51.100.5' },
    }, env);
    expect(second.status).toBe(429);
    expect(second.headers.get('retry-after')).toBeTruthy();
    expect((await readJson<{ error: { code: string } }>(second)).error.code)
      .toBe('RATE_LIMITED');
  });

  it('enforces server-side admin role for content writes', async () => {
    const created = await app.request('/api/auth/session', {
      method: 'POST',
      headers: { Authorization: `Bearer ${validToken}` },
    }, env);
    const userId = (await readJson<{ data: { user: { id: string } } }>(created)).data.user.id;

    const guarded = new Hono<AppEnv>();
    guarded.onError((_err, c) => c.json(failure('ERROR', 'error'), 500));
    guarded.use('*', createAuthMiddleware(async () => ({ uid: 'uid-1' }), repo));
    guarded.post('/api/admin-only', requireRole('admin'), (c) => c.json({ data: { ok: true } }));

    const denied = await guarded.request('/api/admin-only', {
      method: 'POST',
      headers: { Authorization: `Bearer ${validToken}` },
    }, env);
    expect(denied.status).toBe(403);

    repo.setRole(userId, 'admin');
    const allowed = await guarded.request('/api/admin-only', {
      method: 'POST',
      headers: { Authorization: `Bearer ${validToken}` },
    }, env);
    expect(allowed.status).toBe(200);
  });

  it('records a password-change audit event without accepting credentials', async () => {
    await app.request('/api/auth/session', {
      method: 'POST',
      headers: { Authorization: `Bearer ${validToken}` },
    }, env);
    const result = await app.request('/api/me/password-change', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${validToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    }, env);
    expect(result.status).toBe(200);
    expect(await result.json()).toEqual({ data: { changed: true } });
    expect(repo.events.at(-1)?.eventType).toBe('password_change');
  });
});
