export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  /** Pinned Firebase project ID used for issuer/audience verification. */
  FIREBASE_PROJECT_ID: string;
  /** Public Firebase Web config served by /api/config (not secrets). */
  FIREBASE_WEB_API_KEY: string;
  FIREBASE_AUTH_DOMAIN: string;
  FIREBASE_APP_ID: string;
}
