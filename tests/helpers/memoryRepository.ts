import type { Profile, User } from '../../src/shared/contracts';
import type { AuthEventType, UserRepository } from '../../src/server/db/repository';

type CreateUserInput = Parameters<UserRepository['createUser']>[0];
type UpdateUserPatch = Parameters<UserRepository['updateUser']>[1];
type UpdateProfilePatch = Parameters<UserRepository['updateProfile']>[1];
type AuthEventInput = Parameters<UserRepository['recordAuthEvent']>[0];

export class MemoryUserRepository implements UserRepository {
  readonly users = new Map<string, User>();
  readonly profiles = new Map<string, Profile>();
  readonly events: Array<{ userId: string | null; eventType: AuthEventType; createdAt: string }> = [];
  private readonly firebaseUidToId = new Map<string, string>();

  async findByFirebaseUid(uid: string): Promise<User | null> {
    const id = this.firebaseUidToId.get(uid);
    return id ? (this.users.get(id) ?? null) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const normalized = email.toLowerCase();
    for (const user of this.users.values()) {
      if (user.email.toLowerCase() === normalized) return user;
    }
    return null;
  }

  async createUser(input: CreateUserInput): Promise<User> {
    if (await this.findByEmail(input.email)) {
      throw new Error('UNIQUE constraint failed: users.email');
    }
    if (await this.findByFirebaseUid(input.firebaseUid)) {
      throw new Error('UNIQUE constraint failed: users.firebase_uid');
    }
    const user: User = {
      id: input.id,
      email: input.email,
      displayName: input.displayName,
      role: 'student',
      status: 'active',
      timezone: 'Asia/Ho_Chi_Minh',
      createdAt: input.createdAt,
    };
    this.users.set(user.id, user);
    this.firebaseUidToId.set(input.firebaseUid, user.id);
    return user;
  }

  async updateUser(id: string, patch: UpdateUserPatch): Promise<User | null> {
    const user = this.users.get(id);
    if (!user) return null;
    const updated: User = {
      ...user,
      ...(patch.displayName !== undefined ? { displayName: patch.displayName } : {}),
      ...(patch.timezone !== undefined ? { timezone: patch.timezone } : {}),
    };
    this.users.set(id, updated);
    return updated;
  }

  async getProfile(userId: string): Promise<Profile | null> {
    return this.profiles.get(userId) ?? null;
  }

  async createProfile(userId: string, _createdAt: string): Promise<Profile> {
    const profile: Profile = { dailyGoalMinutes: 15, preferredHskVersion: null };
    this.profiles.set(userId, profile);
    return profile;
  }

  async updateProfile(userId: string, patch: UpdateProfilePatch): Promise<Profile | null> {
    const current = this.profiles.get(userId);
    if (!current) return null;
    const updated: Profile = {
      ...current,
      ...(patch.dailyGoalMinutes !== undefined ? { dailyGoalMinutes: patch.dailyGoalMinutes } : {}),
      ...(patch.preferredHskVersion !== undefined
        ? { preferredHskVersion: patch.preferredHskVersion }
        : {}),
    };
    this.profiles.set(userId, updated);
    return updated;
  }

  async recordAuthEvent(input: AuthEventInput): Promise<void> {
    this.events.push({
      userId: input.userId,
      eventType: input.eventType,
      createdAt: input.createdAt,
    });
  }

  keyCache: { keysJson: string; expiresAt: number } | null = null;

  async getAuthKeyCache(): Promise<{ keysJson: string; expiresAt: number } | null> {
    return this.keyCache;
  }

  async setAuthKeyCache(keysJson: string, expiresAt: number): Promise<void> {
    this.keyCache = { keysJson, expiresAt };
  }

  setStatus(userId: string, status: 'active' | 'suspended'): void {
    const user = this.users.get(userId);
    if (user) this.users.set(userId, { ...user, status });
  }

  setRole(userId: string, role: 'student' | 'admin'): void {
    const user = this.users.get(userId);
    if (user) this.users.set(userId, { ...user, role });
  }
}
