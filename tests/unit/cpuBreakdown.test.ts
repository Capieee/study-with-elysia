import { describe, expect, it } from 'vitest';
import type { RsaPublicJwk } from '../../src/server/auth/webCryptoFirebaseVerifier';
import { SignJWT, exportJWK, generateKeyPair } from 'jose';

describe('Web Crypto RSA verification cost (local Node reference)', () => {
  it('measures repeated importKey + verify on a cached JWK', async () => {
    const { publicKey, privateKey } = await generateKeyPair('RS256');
    const jwk = { ...(await exportJWK(publicKey)), kid: 'k1', use: 'sig', alg: 'RS256' } as RsaPublicJwk;
    const now = Math.floor(Date.now() / 1000);
    const token = await new SignJWT({ email: 'x@example.com' })
      .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
      .setIssuer('https://securetoken.google.com/p')
      .setAudience('p')
      .setSubject('uid')
      .setIssuedAt(now)
      .setExpirationTime(now + 3600)
      .sign(privateKey);

    const [headerB64, payloadB64, signatureB64] = token.split('.');
    const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const signature = Uint8Array.from(atob(signatureB64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

    // Warm up
    const warmKey = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    expect(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', warmKey, signature, signingInput)).toBe(true);

    const samples: number[] = [];
    for (let i = 0; i < 20; i++) {
      const start = performance.now();
      const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
      const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signature, signingInput);
      samples.push(performance.now() - start);
      expect(ok).toBe(true);
    }
    console.log('import+verify ms (Node, 20 runs):', samples.map((s) => s.toFixed(2)).join(', '));
  });
});
