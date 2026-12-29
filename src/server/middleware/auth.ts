import { createMiddleware } from 'hono/factory';
import type { Env } from '../env';
import type { UserRepository } from '../db/repository';
import type { TokenVerifier, VerifiedFirebaseClaims } from '../auth/firebaseVerifier';
import type { SessionPayload } from '../../shared/contracts';
import { failure } from '../lib/errors';

export interface AuthVariables {
  session: SessionPayload;
  claims: VerifiedFirebaseClaims;
}

export function createAuthMiddleware(
  verifyToken: TokenVerifier,
  repo: UserRepository,
) {
  return createMiddleware<{ Bindings: Env; Variables: AuthVariables }>(async (c, next) => {
    const authorization = c.req.header('authorization');
    if (!authorization || !authorization.startsWith('Bearer ')) {
      return c.json(failure('UNAUTHENTICATED', 'Vui lòng đăng nhập.'), 401);
    }
    const token = authorization.slice('Bearer '.length).trim();
    if (!token) {
      return c.json(failure('UNAUTHENTICATED', 'Vui lòng đăng nhập.'), 401);
    }

    const claims = await verifyToken(token);
    if (!claims) {
      return c.json(failure('UNAUTHENTICATED', 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'), 401);
    }

    const user = await repo.findByFirebaseUid(claims.uid);
    if (!user) {
      return c.json(failure('UNAUTHENTICATED', 'Tài khoản chưa được khởi tạo.'), 401);
    }
    if (user.status !== 'active') {
      return c.json(failure('ACCOUNT_SUSPENDED', 'Tài khoản đã bị tạm ngưng.'), 403);
    }
    const profile = await repo.getProfile(user.id);
    if (!profile) {
      return c.json(failure('INTERNAL_ERROR', 'Hồ sơ người dùng không tồn tại.'), 500);
    }

    c.set('session', { user, profile });
    c.set('claims', claims);
    await next();
  });
}

export function requireRole(role: 'admin') {
  return createMiddleware<{ Bindings: Env; Variables: AuthVariables }>(async (c, next) => {
    if (c.get('session').user.role !== role) {
      return c.json(failure('FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.'), 403);
    }
    await next();
  });
}
