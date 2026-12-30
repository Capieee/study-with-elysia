import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable(
  'users',
  {
    id: text('id').primaryKey(),
    firebaseUid: text('firebase_uid').notNull().unique(),
    email: text('email').notNull().unique(),
    displayName: text('display_name'),
    role: text('role', { enum: ['student', 'admin'] }).notNull().default('student'),
    status: text('status', { enum: ['active', 'suspended'] }).notNull().default('active'),
    timezone: text('timezone').notNull().default('Asia/Ho_Chi_Minh'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('idx_users_role_status').on(table.role, table.status)],
);

export const userProfiles = sqliteTable('user_profiles', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  dailyGoalMinutes: integer('daily_goal_minutes').notNull().default(15),
  preferredHskVersion: text('preferred_hsk_version'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const authEvents = sqliteTable(
  'auth_events',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
    eventType: text('event_type', {
      enum: ['sign_in', 'register', 'token_rejected', 'password_change'],
    }).notNull(),
    ipHash: text('ip_hash'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('idx_auth_events_user_created').on(table.userId, table.createdAt),
    index('idx_auth_events_created').on(table.createdAt),
  ],
);

export const authKeyCache = sqliteTable('auth_key_cache', {
  id: integer('id').primaryKey(),
  keysJson: text('keys_json').notNull(),
  expiresAt: integer('expires_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export type UserRow = typeof users.$inferSelect;
export type ProfileRow = typeof userProfiles.$inferSelect;
