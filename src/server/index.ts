import type { Hono } from 'hono';
import { createWebCryptoFirebaseVerifier } from './auth/webCryptoFirebaseVerifier';
import { createApp } from './app';
import { createD1UserRepository } from './db/d1Repository';
import { createAuthMiddleware } from './middleware/auth';
import { TokenBucketLimiter } from './middleware/rateLimit';
import type { Env } from './env';
import type { AppEnv } from './types';

let cachedApp: { projectId: string; instance: Hono<AppEnv> } | null = null;

function getApp(env: Env): Hono<AppEnv> {
  if (cachedApp && cachedApp.projectId === env.FIREBASE_PROJECT_ID) {
    return cachedApp.instance;
  }
  const repo = createD1UserRepository(env.DB);
  const verifyToken = createWebCryptoFirebaseVerifier({
    projectId: env.FIREBASE_PROJECT_ID,
    cache: {
      load: () => repo.getAuthKeyCache(),
      save: (keysJson, expiresAt) => repo.setAuthKeyCache(keysJson, expiresAt),
    },
  });
  const limiter = new TokenBucketLimiter({ capacity: 20, refillPerSecond: 0.5 });
  const authMiddleware = createAuthMiddleware(verifyToken, repo);

  const instance = createApp({
    repo,
    verifyToken,
    limiter,
    authMiddleware,
  });
  cachedApp = { projectId: env.FIREBASE_PROJECT_ID, instance };
  return instance;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/') && env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return getApp(env).fetch(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
