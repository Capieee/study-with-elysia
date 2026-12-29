import type { Hono } from 'hono';
import type { AppEnv } from '../types';
import { success } from '../lib/errors';

export function registerHealthRoutes(app: Hono<AppEnv>): void {
  app.get('/api/health', (c) =>
    c.json(success({ status: 'ok', timestamp: new Date().toISOString() })),
  );
}
