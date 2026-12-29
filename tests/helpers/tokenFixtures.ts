import { exportJWK, generateKeyPair, SignJWT, type JWK } from 'jose';

export const TEST_PROJECT_ID = 'test-project';
export const TEST_ISSUER = `https://securetoken.google.com/${TEST_PROJECT_ID}`;
export const TEST_KID = 'test-key-1';

export interface TestTokenFixture {
  publicJwk: JWK;
  signToken: (options?: {
    uid?: string;
    email?: string;
    issuer?: string;
    audience?: string;
    expiresInSeconds?: number;
    alg?: 'RS256' | 'HS256';
    kid?: string | null;
  }) => Promise<string>;
}

/** Test-only RSA key pair; never used outside Vitest. */
export async function createTestTokenFixture(): Promise<TestTokenFixture> {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const publicJwk: JWK = {
    ...(await exportJWK(publicKey)),
    kid: TEST_KID,
    use: 'sig',
    alg: 'RS256',
  };

  return {
    publicJwk,
    async signToken(options = {}) {
      const now = Math.floor(Date.now() / 1000);
      const alg = options.alg ?? 'RS256';
      const signingKey: CryptoKey | Uint8Array = alg === 'HS256'
        ? new TextEncoder().encode('test-secret-that-must-never-be-used-in-production')
        : privateKey;
      const jwt = new SignJWT({
        email: options.email ?? 'student@example.com',
        email_verified: true,
        auth_time: now,
      })
        .setProtectedHeader({
          alg,
          ...(options.kid === null ? {} : { kid: options.kid ?? TEST_KID }),
        })
        .setIssuer(options.issuer ?? TEST_ISSUER)
        .setAudience(options.audience ?? TEST_PROJECT_ID)
        .setSubject(options.uid ?? 'firebase-uid-1')
        .setIssuedAt(now)
        .setExpirationTime(now + (options.expiresInSeconds ?? 3600));

      return jwt.sign(signingKey);
    },
  };
}
