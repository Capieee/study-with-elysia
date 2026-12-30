import type { AuthKeyCache } from './firebaseVerifier';
import type { VerifiedFirebaseClaims } from './firebaseVerifier';

export const GOOGLE_FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

export interface RsaPublicJwk extends JsonWebKey {
  kid: string;
  kty: 'RSA';
  n: string;
  e: string;
}

interface CachedKeys {
  keys: RsaPublicJwk[];
  expiresAt: number;
}

interface FirebaseVerifierOptions {
  projectId: string;
  fetchImpl?: typeof fetch;
  now?: () => number;
  certsUrl?: string;
  cache?: AuthKeyCache;
  loadKeys?: () => Promise<{ keys: RsaPublicJwk[]; maxAge: number }>;
}

function decodeBase64Url(input: string): Uint8Array {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function parseMaxAge(cacheControl: string | null): number {
  const match = /max-age=(\d+)/i.exec(cacheControl ?? '');
  const seconds = match ? Number(match[1]) : 3600;
  return Math.min(Math.max(seconds, 60), 86400);
}

/**
 * Minimal Firebase ID token verifier for Cloudflare Workers Free.
 * Uses native Web Crypto only on the hot path (no `jose` bundle/eval cost):
 * JWKs converted from Google's X.509 certs are cached in D1 across isolates.
 */
export function createWebCryptoFirebaseVerifier(
  options: FirebaseVerifierOptions,
): (token: string) => Promise<VerifiedFirebaseClaims | null> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? (() => Math.floor(Date.now() / 1000));
  const certsUrl = options.certsUrl ?? GOOGLE_FIREBASE_CERTS_URL;
  const issuer = `https://securetoken.google.com/${options.projectId}`;
  const audience = options.projectId;

  let cached: CachedKeys | null = null;
  let inFlight: Promise<CachedKeys> | null = null;
  const keyCache = new Map<string, CryptoKey>();

  async function fetchRemoteKeys(): Promise<{ keys: RsaPublicJwk[]; maxAge: number }> {
    const response = await fetchImpl(certsUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch Firebase public keys: ${response.status}`);
    }
    const certs = (await response.json()) as Record<string, string>;
    const entries = await Promise.all(
      Object.entries(certs).map(async ([kid, certPem]) => {
        const pem = certPem.replace(/-----BEGIN CERTIFICATE-----|-----END CERTIFICATE-----|\s/g, '');
        const der = decodeBase64Url(pem);
        const key = await crypto.subtle.importKey(
          'spki',
          der,
          { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
          true,
          ['verify'],
        );
        const jwk = await crypto.subtle.exportKey('jwk', key);
        return { ...jwk, kid, use: 'sig', alg: 'RS256' } as RsaPublicJwk;
      }),
    );
    return { keys: entries, maxAge: parseMaxAge(response.headers.get('cache-control')) };
  }

  async function loadKeys(current: number): Promise<CachedKeys> {
    if (cached && current < cached.expiresAt) return cached;
    if (inFlight) return inFlight;

    inFlight = (async () => {
      if (options.cache) {
        try {
          const stored = await options.cache.load();
          if (stored && current < stored.expiresAt) {
            const keys = JSON.parse(stored.keysJson) as RsaPublicJwk[];
            if (Array.isArray(keys) && keys.length > 0) {
              const result: CachedKeys = { keys, expiresAt: stored.expiresAt };
              cached = result;
              return result;
            }
          }
        } catch {
          // Fall back to Google's certs on cache errors.
        }
      }

      const { keys, maxAge } = await (options.loadKeys ?? fetchRemoteKeys)();
      const result: CachedKeys = { keys, expiresAt: current + maxAge };
      if (options.cache) {
        try {
          await options.cache.save(JSON.stringify(keys), result.expiresAt);
        } catch {
          // Best-effort cache write.
        }
      }
      cached = result;
      return result;
    })();

    try {
      return await inFlight;
    } finally {
      inFlight = null;
    }
  }

  return async (token: string): Promise<VerifiedFirebaseClaims | null> => {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const [headerB64, payloadB64, signatureB64] = parts;

      const header = JSON.parse(new TextDecoder().decode(decodeBase64Url(headerB64))) as {
        alg?: string;
        kid?: string;
      };
      if (header.alg !== 'RS256' || typeof header.kid !== 'string') return null;

      const current = now();
      const { keys, expiresAt } = await loadKeys(current);
      const jwk = keys.find((k) => k.kid === header.kid);
      if (!jwk || !jwk.n || !jwk.e) return null;

      let key = keyCache.get(header.kid);
      if (!key) {
        key = await crypto.subtle.importKey(
          'jwk',
          jwk,
          { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
          false,
          ['verify'],
        );
        keyCache.set(header.kid, key);
      }
      const valid = await crypto.subtle.verify(
        'RSASSA-PKCS1-v1_5',
        key,
        decodeBase64Url(signatureB64),
        new TextEncoder().encode(`${headerB64}.${payloadB64}`),
      );
      if (!valid || current >= expiresAt) return null;

      const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(payloadB64))) as {
        iss?: string;
        aud?: string;
        sub?: string;
        exp?: number;
        iat?: number;
        auth_time?: number;
        email?: string;
        email_verified?: boolean;
      };
      if (payload.iss !== issuer || payload.aud !== audience) return null;
      if (typeof payload.sub !== 'string' || payload.sub.length === 0) return null;
      if (typeof payload.exp !== 'number' || payload.exp + 30 <= current) return null;

      return {
        uid: payload.sub,
        email: typeof payload.email === 'string' ? payload.email.toLowerCase() : undefined,
        emailVerified: payload.email_verified === true,
        authTime: typeof payload.auth_time === 'number' ? payload.auth_time : undefined,
      };
    } catch {
      return null;
    }
  };
}
