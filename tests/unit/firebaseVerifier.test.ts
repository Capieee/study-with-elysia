import { describe, expect, it, vi } from 'vitest';
import { createFirebaseTokenVerifier } from '../../src/server/auth/firebaseVerifier';
import { createTestTokenFixture, TEST_PROJECT_ID } from '../helpers/tokenFixtures';

describe('createFirebaseTokenVerifier', () => {
  it('accepts a valid RS256 token with matching issuer, audience and subject', async () => {
    const fixture = await createTestTokenFixture();
    const verify = createFirebaseTokenVerifier({
      projectId: TEST_PROJECT_ID,
      loadKeys: async () => ({ keys: [fixture.publicJwk], maxAge: 3600 }),
    });

    const token = await fixture.signToken({ uid: 'uid-123', email: 'USER@Example.com' });
    const claims = await verify(token);

    expect(claims).toEqual({
      uid: 'uid-123',
      email: 'user@example.com',
      emailVerified: true,
      authTime: expect.any(Number),
    });
  });

  it('rejects a token from another issuer', async () => {
    const fixture = await createTestTokenFixture();
    const verify = createFirebaseTokenVerifier({
      projectId: TEST_PROJECT_ID,
      loadKeys: async () => ({ keys: [fixture.publicJwk], maxAge: 3600 }),
    });
    const token = await fixture.signToken({ issuer: 'https://securetoken.google.com/other-project' });
    expect(await verify(token)).toBeNull();
  });

  it('rejects a token with a different audience', async () => {
    const fixture = await createTestTokenFixture();
    const verify = createFirebaseTokenVerifier({
      projectId: TEST_PROJECT_ID,
      loadKeys: async () => ({ keys: [fixture.publicJwk], maxAge: 3600 }),
    });
    const token = await fixture.signToken({ audience: 'other-project' });
    expect(await verify(token)).toBeNull();
  });

  it('rejects an expired token', async () => {
    const fixture = await createTestTokenFixture();
    const verify = createFirebaseTokenVerifier({
      projectId: TEST_PROJECT_ID,
      loadKeys: async () => ({ keys: [fixture.publicJwk], maxAge: 3600 }),
    });
    const token = await fixture.signToken({ expiresInSeconds: -120 });
    expect(await verify(token)).toBeNull();
  });

  it('rejects an alg=HS256 token (algorithm confusion)', async () => {
    const fixture = await createTestTokenFixture();
    const verify = createFirebaseTokenVerifier({
      projectId: TEST_PROJECT_ID,
      loadKeys: async () => ({ keys: [fixture.publicJwk], maxAge: 3600 }),
    });
    const token = await fixture.signToken({ alg: 'HS256' });
    expect(await verify(token)).toBeNull();
  });

  it('rejects a token without kid', async () => {
    const fixture = await createTestTokenFixture();
    const verify = createFirebaseTokenVerifier({
      projectId: TEST_PROJECT_ID,
      loadKeys: async () => ({ keys: [fixture.publicJwk], maxAge: 3600 }),
    });
    const token = await fixture.signToken({ kid: null });
    expect(await verify(token)).toBeNull();
  });

  it('caches public keys until their max-age expires', async () => {
    const fixture = await createTestTokenFixture();
    let clock = 1000;
    const loadKeys = vi.fn(async () => ({ keys: [fixture.publicJwk], maxAge: 60 }));
    const verify = createFirebaseTokenVerifier({
      projectId: TEST_PROJECT_ID,
      now: () => clock,
      loadKeys,
    });
    const token = await fixture.signToken();

    expect(await verify(token)).not.toBeNull();
    clock += 30;
    expect(await verify(token)).not.toBeNull();
    expect(loadKeys).toHaveBeenCalledTimes(1);

    clock += 31;
    expect(await verify(token)).not.toBeNull();
    expect(loadKeys).toHaveBeenCalledTimes(2);
  });
});
