import type { Hono } from 'hono';
import { sessionRequestSchema } from '../../shared/contracts';
import { extractBearer } from '../auth/extractBearer';
import type { TokenVerifier } from '../auth/firebaseVerifier';
import { resolveSession } from '../auth/sessionService';
import type { UserRepository } from '../db/repository';
import { failure, success } from '../lib/errors';
import { hashIp } from '../lib/ipHash';
import { parseBody } from '../lib/validation';
import type { AuthVariables } from '../middleware/auth';
import { rateLimitMiddleware, type TokenBucketLimiter } from '../middleware/rateLimit';
import type { AppEnv } from '../types';

export interface AuthRouteDependencies {
  repo: UserRepository;
  verifyToken: TokenVerifier;
  limiter: TokenBucketLimiter;
  now?: () => string;
}

export function registerAuthRoutes(
  app: Hono<{ Bindings: AppEnv['Bindings']; Variables: AuthVariables }>,
  deps: AuthRouteDependencies,
): void {
  app.post('/api/auth/session', rateLimitMiddleware(deps.limiter), async (c) => {
    const token = extractBearer(c.req.header('authorization'));
    if (!token) {
      return c.json(failure('UNAUTHENTICATED', 'Vui lòng đăng nhập.'), 401);
    }
    const claims = await deps.verifyToken(token);
    if (!claims) {
      return c.json(
        failure('UNAUTHENTICATED', 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'),
        401,
      );
    }

    const body = await parseBody(c, sessionRequestSchema, true);
    const ipHash = await hashIp(c.req.header('cf-connecting-ip'), c.env.FIREBASE_PROJECT_ID);
    const { session, isNew } = await resolveSession(deps.repo, claims, {
      displayName: body.displayName,
      now: deps.now,
      ipHash,
    });
    return c.json(success(session), isNew ? 201 : 200);
  });
}
