import type { Hono } from 'hono';
import type { PublicConfig } from '../../shared/contracts';
import { createEmailSender } from '../adapters/email';
import { deterministicAssistant } from '../adapters/ai';
import { success } from '../lib/errors';
import type { AppEnv } from '../types';

export function registerConfigRoutes(app: Hono<AppEnv>): void {
  app.get('/api/config', (c) => {
    const env = c.env;
    const ready = Boolean(
      env.FIREBASE_PROJECT_ID &&
      env.FIREBASE_WEB_API_KEY &&
      env.FIREBASE_AUTH_DOMAIN &&
      env.FIREBASE_APP_ID,
    );
    const config: PublicConfig = {
      firebase: ready
        ? {
            apiKey: env.FIREBASE_WEB_API_KEY,
            authDomain: env.FIREBASE_AUTH_DOMAIN,
            projectId: env.FIREBASE_PROJECT_ID,
            appId: env.FIREBASE_APP_ID,
          }
        : null,
      emailResetEnabled: createEmailSender().enabled,
      aiAvailable: deterministicAssistant.available,
    };
    return c.json(success(config));
  });
}
