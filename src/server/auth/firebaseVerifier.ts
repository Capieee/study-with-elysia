import {
  createLocalJWKSet,
  decodeProtectedHeader,
  exportJWK,
  importX509,
  jwtVerify,
  type JWK,
} from 'jose';

export const GOOGLE_FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

export interface VerifiedFirebaseClaims {
  uid: string;
  email?: string;
  emailVerified?: boolean;
  authTime?: number;
}

export type TokenVerifier = (token: string) => Promise<VerifiedFirebaseClaims | null>;

export interface AuthKeyCache {
  load(): Promise<{ keysJson: string; expiresAt: number } | null>;
  save(keysJson: string, expiresAt: number): Promise<void>;
}

export interface FirebaseVerifierOptions {
  projectId: string;
  fetchImpl?: typeof fetch;
  now?: () => number;
  certsUrl?: string;
  /** Optional shared cache (D1) so cold isolates skip X.509-to-JWK conversion CPU. */
  cache?: AuthKeyCache;
  /** Injectable key loader for tests; production loads Google X.509 certificates. */
  loadKeys?: () => Promise<{ keys: JWK[]; maxAge: number }>;
}

interface CachedKeys {
  keys: JWK[];
  expiresAt: number;
}

function parseMaxAge(cacheControl: string | null): number {
  const match = /max-age=(\d+)/i.exec(cacheControl ?? '');
  const seconds = match ? Number(match[1]) : 3600;
  return Math.min(Math.max(seconds, 60), 86400);
}

async function x509ToJwk(kid: string, certPem: string): Promise<JWK> {
  const key = await importX509(certPem, 'RS256');
  const jwk = await exportJWK(key);
  return { ...jwk, kid, use: 'sig', alg: 'RS256' };
}

/**
 * Verifies Firebase ID tokens on Cloudflare Workers using Web Crypto via `jose`.
 * Google publishes Firebase signing keys as X.509 certificates, so each cert is
 * converted to a JWK and cached for the duration advertised in Cache-Control.
 * Issuer, audience, algorithm, expiry and subject are always enforced.
 */
export function createFirebaseTokenVerifier(options: FirebaseVerifierOptions): TokenVerifier {
  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? (() => Math.floor(Date.now() / 1000));
  const certsUrl = options.certsUrl ?? GOOGLE_FIREBASE_CERTS_URL;
  const issuer = `https://securetoken.google.com/${options.projectId}`;
  const audience = options.projectId;

  let cached: CachedKeys | null = null;
  let inFlight: Promise<CachedKeys> | null = null;

  async function fetchRemoteKeys(): Promise<{ keys: JWK[]; maxAge: number }> {
    const response = await fetchImpl(certsUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch Firebase public keys: ${response.status}`);
    }
    const certs = (await response.json()) as Record<string, string>;
    const keys = await Promise.all(
      Object.entries(certs).map(async ([kid, cert]) => x509ToJwk(kid, cert)),
    );
    return { keys, maxAge: parseMaxAge(response.headers.get('cache-control')) };
  }

  async function loadKeys(): Promise<CachedKeys> {
    const current = now();
    if (cached && current < cached.expiresAt) return cached;
    if (inFlight) return inFlight;

    inFlight = (async () => {
      if (options.cache) {
        try {
          const stored = await options.cache.load();
          if (stored && current < stored.expiresAt) {
            const keys = JSON.parse(stored.keysJson) as JWK[];
            if (Array.isArray(keys) && keys.length > 0) {
              const result: CachedKeys = { keys, expiresAt: stored.expiresAt };
              cached = result;
              return result;
            }
          }
        } catch {
          // A corrupt or unavailable cache falls back to Google's public certs.
        }
      }

      const { keys, maxAge } = await (options.loadKeys ?? fetchRemoteKeys)();
      const result: CachedKeys = { keys, expiresAt: now() + maxAge };
      if (options.cache) {
        try {
          await options.cache.save(JSON.stringify(keys), result.expiresAt);
        } catch {
          // Cache writes are best-effort; never fail authentication for them.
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
      const header = decodeProtectedHeader(token);
      if (header.alg !== 'RS256' || typeof header.kid !== 'string') return null;

      const { keys } = await loadKeys();
      const { payload } = await jwtVerify(token, createLocalJWKSet({ keys }), {
        issuer,
        audience,
        algorithms: ['RS256'],
        clockTolerance: 30,
      });

      if (typeof payload.sub !== 'string' || payload.sub.length === 0) return null;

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
