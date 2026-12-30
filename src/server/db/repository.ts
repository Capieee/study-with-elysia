import type { Profile, User } from '../../shared/contracts';

export type AuthEventType = 'sign_in' | 'register' | 'token_rejected' | 'password_change';

export interface UserRepository {
  findByFirebaseUid(uid: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  createUser(input: {
    id: string;
    firebaseUid: string;
    email: string;
    displayName: string | null;
    createdAt: string;
  }): Promise<User>;
  updateUser(
    id: string,
    patch: { displayName?: string; timezone?: string; updatedAt: string },
  ): Promise<User | null>;
  getProfile(userId: string): Promise<Profile | null>;
  createProfile(userId: string, createdAt: string): Promise<Profile>;
  updateProfile(
    userId: string,
    patch: { dailyGoalMinutes?: number; preferredHskVersion?: string | null; updatedAt: string },
  ): Promise<Profile | null>;
  recordAuthEvent(input: {
    userId: string | null;
    eventType: AuthEventType;
    ipHash: string | null;
    createdAt: string;
  }): Promise<void>;
  getAuthKeyCache(): Promise<{ keysJson: string; expiresAt: number } | null>;
  setAuthKeyCache(keysJson: string, expiresAt: number): Promise<void>;
}
