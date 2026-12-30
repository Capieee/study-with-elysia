import type { Profile, User } from '../../shared/contracts';
import type { UserRepository } from './repository';

interface UserRow {
  id: string;
  firebase_uid: string;
  email: string;
  display_name: string | null;
  role: 'student' | 'admin';
  status: 'active' | 'suspended';
  timezone: string;
  created_at: string;
}

interface ProfileRow {
  user_id: string;
  daily_goal_minutes: number;
  preferred_hsk_version: string | null;
}

function mapUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    status: row.status,
    timezone: row.timezone,
    createdAt: row.created_at,
  };
}

function mapProfile(row: ProfileRow): Profile {
  return {
    dailyGoalMinutes: row.daily_goal_minutes,
    preferredHskVersion: row.preferred_hsk_version,
  };
}

/**
 * Plain D1 prepared statements keep the Workers hot-path bundle small.
 * Cold isolate module evaluation is a significant part of the 10 ms Workers Free CPU budget.
 */
export function createD1UserRepository(d1: D1Database): UserRepository {
  return {
    async findByFirebaseUid(uid: string): Promise<User | null> {
      const row = await d1.prepare('SELECT * FROM users WHERE firebase_uid = ? LIMIT 1')
        .bind(uid).first<UserRow>();
      return row ? mapUser(row) : null;
    },

    async findByEmail(email: string): Promise<User | null> {
      const row = await d1.prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE LIMIT 1')
        .bind(email).first<UserRow>();
      return row ? mapUser(row) : null;
    },

    async createUser(input): Promise<User> {
      await d1.prepare(
        'INSERT INTO users (id, firebase_uid, email, display_name, role, status, timezone, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      ).bind(
        input.id,
        input.firebaseUid,
        input.email,
        input.displayName,
        'student',
        'active',
        'Asia/Ho_Chi_Minh',
        input.createdAt,
        input.createdAt,
      ).run();
      return {
        id: input.id,
        email: input.email,
        displayName: input.displayName,
        role: 'student',
        status: 'active',
        timezone: 'Asia/Ho_Chi_Minh',
        createdAt: input.createdAt,
      };
    },

    async updateUser(id, patch): Promise<User | null> {
      await d1.prepare(
        'UPDATE users SET display_name = COALESCE(?, display_name), timezone = COALESCE(?, timezone), updated_at = ? WHERE id = ?',
      ).bind(patch.displayName ?? null, patch.timezone ?? null, patch.updatedAt, id).run();
      const row = await d1.prepare('SELECT * FROM users WHERE id = ? LIMIT 1')
        .bind(id).first<UserRow>();
      return row ? mapUser(row) : null;
    },

    async getProfile(userId: string): Promise<Profile | null> {
      const row = await d1.prepare('SELECT * FROM user_profiles WHERE user_id = ? LIMIT 1')
        .bind(userId).first<ProfileRow>();
      return row ? mapProfile(row) : null;
    },

    async createProfile(userId, createdAt): Promise<Profile> {
      const profile: Profile = { dailyGoalMinutes: 15, preferredHskVersion: null };
      await d1.prepare(
        'INSERT INTO user_profiles (user_id, daily_goal_minutes, preferred_hsk_version, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      ).bind(userId, 15, null, createdAt, createdAt).run();
      return profile;
    },

    async updateProfile(userId, patch): Promise<Profile | null> {
      await d1.prepare(
        'UPDATE user_profiles SET daily_goal_minutes = COALESCE(?, daily_goal_minutes), preferred_hsk_version = COALESCE(?, preferred_hsk_version), updated_at = ? WHERE user_id = ?',
      ).bind(
        patch.dailyGoalMinutes ?? null,
        patch.preferredHskVersion ?? null,
        patch.updatedAt,
        userId,
      ).run();
      const row = await d1.prepare('SELECT * FROM user_profiles WHERE user_id = ? LIMIT 1')
        .bind(userId).first<ProfileRow>();
      return row ? mapProfile(row) : null;
    },

    async recordAuthEvent(input): Promise<void> {
      await d1.prepare(
        'INSERT INTO auth_events (id, user_id, event_type, ip_hash, created_at) VALUES (?, ?, ?, ?, ?)',
      ).bind(crypto.randomUUID(), input.userId, input.eventType, input.ipHash, input.createdAt).run();
    },

    async getAuthKeyCache(): Promise<{ keysJson: string; expiresAt: number } | null> {
      const row = await d1.prepare('SELECT keys_json, expires_at FROM auth_key_cache WHERE id = 1')
        .first<{ keys_json: string; expires_at: number }>();
      return row ? { keysJson: row.keys_json, expiresAt: row.expires_at } : null;
    },

    async setAuthKeyCache(keysJson, expiresAt): Promise<void> {
      const timestamp = new Date().toISOString();
      await d1.prepare(
        'INSERT INTO auth_key_cache (id, keys_json, expires_at, updated_at) VALUES (1, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET keys_json = excluded.keys_json, expires_at = excluded.expires_at, updated_at = excluded.updated_at',
      ).bind(keysJson, expiresAt, timestamp).run();
    },
  };
}
