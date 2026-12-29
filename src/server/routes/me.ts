import type { Hono } from 'hono';
import { profilePatchSchema } from '../../shared/contracts';
import type { UserRepository } from '../db/repository';
import { AppError, success } from '../lib/errors';
import { parseBody } from '../lib/validation';
import { rateLimitMiddleware, type TokenBucketLimiter } from '../middleware/rateLimit';
import type { AppEnv } from '../types';

export interface MeRouteDependencies {
  repo: UserRepository;
  limiter: TokenBucketLimiter;
  now?: () => string;
}

export function registerMeRoutes(
  app: Hono<AppEnv>,
  deps: MeRouteDependencies,
): void {
  app.get('/api/me', (c) => c.json(success(c.get('session'))));

  app.patch('/api/me/profile', rateLimitMiddleware(deps.limiter), async (c) => {
    const patch = await parseBody(c, profilePatchSchema);
    const timestamp = deps.now?.() ?? new Date().toISOString();
    const current = c.get('session');

    let user = current.user;
    if (patch.displayName !== undefined) {
      const updated = await deps.repo.updateUser(user.id, {
        displayName: patch.displayName,
        updatedAt: timestamp,
      });
      if (!updated) throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');
      user = updated;
    }

    let profile = current.profile;
    if (patch.dailyGoalMinutes !== undefined) {
      const updated = await deps.repo.updateProfile(user.id, {
        dailyGoalMinutes: patch.dailyGoalMinutes,
        updatedAt: timestamp,
      });
      if (!updated) throw new AppError(404, 'PROFILE_NOT_FOUND', 'Không tìm thấy hồ sơ.');
      profile = updated;
    }

    if (patch.timezone !== undefined) {
      const updated = await deps.repo.updateUser(user.id, {
        timezone: patch.timezone,
        updatedAt: timestamp,
      });
      if (!updated) throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');
      user = updated;
    }

    return c.json(success({ user, profile }));
  });

  /**
   * Audit acknowledgement after the client has completed reauthentication and
   * password update with Firebase Auth. This endpoint never receives passwords.
   */
  app.post('/api/me/password-change', rateLimitMiddleware(deps.limiter), async (c) => {
    const session = c.get('session');
    await deps.repo.recordAuthEvent({
      userId: session.user.id,
      eventType: 'password_change',
      ipHash: null,
      createdAt: deps.now?.() ?? new Date().toISOString(),
    });
    return c.json(success({ changed: true }));
  });
}
