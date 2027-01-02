import { Hono } from 'hono';
import type { createAuthMiddleware } from './middleware/auth';
import { securityHeaders } from './middleware/security';
import { toErrorResponse, failure } from './lib/errors';
import { registerHealthRoutes } from './routes/health';
import { registerConfigRoutes } from './routes/config';
import { registerAuthRoutes, type AuthRouteDependencies } from './routes/auth';
import { registerMeRoutes, type MeRouteDependencies } from './routes/me';
import { registerContentRoutes } from './routes/content';
import { registerLearningRoutes } from './routes/learning';
import { registerFlashcardRoutes } from './routes/flashcards';
import { registerDashboardRoutes } from './routes/dashboard';
import { registerExamRoutes } from './routes/exams';
import { registerVideoRoutes } from './routes/video';
import type { AppEnv } from './types';

export interface AppDependencies extends AuthRouteDependencies, MeRouteDependencies {
  authMiddleware: ReturnType<typeof createAuthMiddleware>;
}

export function createApp(deps: AppDependencies): Hono<AppEnv> {
  const app = new Hono<AppEnv>();

  app.onError(toErrorResponse);
  app.notFound((c) => c.json(failure('NOT_FOUND', 'Không tìm thấy tài nguyên yêu cầu.'), 404));
  app.use('*', securityHeaders);

  registerHealthRoutes(app);
  registerConfigRoutes(app);
  registerAuthRoutes(app, deps);

  app.use('/api/me', deps.authMiddleware);
  app.use('/api/me/*', deps.authMiddleware);
  registerMeRoutes(app, deps);

  app.use('/api/dictionary', deps.authMiddleware);
  app.use('/api/vocabulary', deps.authMiddleware);
  app.use('/api/vocabulary/*', deps.authMiddleware);
  app.use('/api/courses', deps.authMiddleware);
  app.use('/api/courses/*', deps.authMiddleware);
  app.use('/api/favorites', deps.authMiddleware);
  app.use('/api/favorites/*', deps.authMiddleware);
  app.use('/api/search-history', deps.authMiddleware);
  app.use('/api/grammar', deps.authMiddleware);
  app.use('/api/grammar/*', deps.authMiddleware);
  app.use('/api/lessons/*', deps.authMiddleware);
  app.use('/api/flashcards', deps.authMiddleware);
  app.use('/api/flashcards/*', deps.authMiddleware);
  app.use('/api/dashboard', deps.authMiddleware);
  app.use('/api/exams', deps.authMiddleware);
  app.use('/api/exams/*', deps.authMiddleware);
  app.use('/api/video', deps.authMiddleware);
  app.use('/api/video/*', deps.authMiddleware);
  registerContentRoutes(app);
  registerLearningRoutes(app);
  registerFlashcardRoutes(app);
  registerDashboardRoutes(app);
  registerExamRoutes(app);
  registerVideoRoutes(app);

  return app;
}
