import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import type { Profile, User } from '../../shared/contracts';
import { authEvents, authKeyCache, userProfiles, users, type ProfileRow, type UserRow } from './schema';
import type { AuthEventType, UserRepository } from './repository';

function mapUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    role: row.role,
    status: row.status,
    timezone: row.timezone,
    createdAt: row.createdAt,
  };
}

function mapProfile(row: ProfileRow): Profile {
  return {
    dailyGoalMinutes: row.dailyGoalMinutes,
    preferredHskVersion: row.preferredHskVersion,
  };
}

export function createD1UserRepository(d1: D1Database): UserRepository {
  const db = drizzle(d1, { schema: { users, userProfiles, authEvents, authKeyCache } });

  return {
    async findByFirebaseUid(uid: string): Promise<User | null> {
      const rows = await db.select().from(users).where(eq(users.firebaseUid, uid)).limit(1).all();
      return rows[0] ? mapUser(rows[0]) : null;
    },

    async findByEmail(email: string): Promise<User | null> {
      const rows = await db.select().from(users).where(eq(users.email, email)).limit(1).all();
      return rows[0] ? mapUser(rows[0]) : null;
    },

    async createUser(input): Promise<User> {
      await db.insert(users).values({
        id: input.id,
        firebaseUid: input.firebaseUid,
        email: input.email,
        displayName: input.displayName,
        role: 'student',
        status: 'active',
        timezone: 'Asia/Ho_Chi_Minh',
        createdAt: input.createdAt,
        updatedAt: input.createdAt,
      }).run();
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
      await db.update(users).set({
        ...(patch.displayName !== undefined ? { displayName: patch.displayName } : {}),
        ...(patch.timezone !== undefined ? { timezone: patch.timezone } : {}),
        updatedAt: patch.updatedAt,
      }).where(eq(users.id, id)).run();
      const rows = await db.select().from(users).where(eq(users.id, id)).limit(1).all();
      return rows[0] ? mapUser(rows[0]) : null;
    },

    async getProfile(userId: string): Promise<Profile | null> {
      const rows = await db.select().from(userProfiles)
        .where(eq(userProfiles.userId, userId)).limit(1).all();
      return rows[0] ? mapProfile(rows[0]) : null;
    },

    async createProfile(userId, createdAt): Promise<Profile> {
      const profile: Profile = { dailyGoalMinutes: 15, preferredHskVersion: null };
      await db.insert(userProfiles).values({
        userId,
        dailyGoalMinutes: profile.dailyGoalMinutes,
        preferredHskVersion: profile.preferredHskVersion,
        createdAt,
        updatedAt: createdAt,
      }).run();
      return profile;
    },

    async updateProfile(userId, patch): Promise<Profile | null> {
      await db.update(userProfiles).set({
        ...(patch.dailyGoalMinutes !== undefined ? { dailyGoalMinutes: patch.dailyGoalMinutes } : {}),
        ...(patch.preferredHskVersion !== undefined ? { preferredHskVersion: patch.preferredHskVersion } : {}),
        updatedAt: patch.updatedAt,
      }).where(eq(userProfiles.userId, userId)).run();
      const rows = await db.select().from(userProfiles)
        .where(eq(userProfiles.userId, userId)).limit(1).all();
      return rows[0] ? mapProfile(rows[0]) : null;
    },

    async recordAuthEvent(input): Promise<void> {
      await db.insert(authEvents).values({
        id: crypto.randomUUID(),
        userId: input.userId,
        eventType: input.eventType as AuthEventType,
        ipHash: input.ipHash,
        createdAt: input.createdAt,
      }).run();
    },

    async getAuthKeyCache(): Promise<{ keysJson: string; expiresAt: number } | null> {
      const rows = await db.select().from(authKeyCache).where(eq(authKeyCache.id, 1)).limit(1).all();
      const row = rows[0];
      return row ? { keysJson: row.keysJson, expiresAt: row.expiresAt } : null;
    },

    async setAuthKeyCache(keysJson, expiresAt): Promise<void> {
      await db.insert(authKeyCache).values({
        id: 1,
        keysJson,
        expiresAt,
        updatedAt: new Date().toISOString(),
      }).onConflictDoUpdate({
        target: authKeyCache.id,
        set: { keysJson, expiresAt, updatedAt: new Date().toISOString() },
      }).run();
    },
  };
}
