import {
  objectSchema,
  optionalInt,
  optionalLiteral,
  optionalString,
  requiredString,
  type Schema,
} from './schemas';

export type UserRole = 'student' | 'admin';
export type UserStatus = 'active' | 'suspended';

export interface User {
  id: string;
  email: string;
  displayName: string | null;
  role: UserRole;
  status: UserStatus;
  timezone: string;
  createdAt: string;
}

export interface Profile {
  dailyGoalMinutes: number;
  preferredHskVersion: string | null;
}

export interface PublicConfig {
  firebase: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    appId: string;
  } | null;
  emailResetEnabled: boolean;
  aiAvailable: boolean;
}

export interface SessionRequest {
  displayName?: string;
}

export interface ProfilePatch {
  displayName?: string;
  dailyGoalMinutes?: number;
  timezone?: string;
}

export interface ApiSuccess<T> {
  data: T;
}

export interface ApiFailure {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export interface SessionPayload {
  user: User;
  profile: Profile;
}

export const sessionRequestSchema: Schema<SessionRequest> = objectSchema<SessionRequest>({
  displayName: optionalString(true, 1, 80),
});

export const profilePatchSchema: Schema<ProfilePatch> = objectSchema<ProfilePatch>(
  {
    displayName: optionalString(true, 1, 80),
    dailyGoalMinutes: optionalInt(5, 240),
    timezone: optionalString(true, 1, 64),
  },
  {
    refine(value, issues) {
      if (Object.values(value).every((v) => v === undefined)) {
        issues.push({ path: '', message: 'At least one field is required.' });
      }
    },
  },
);

export const userSchema: Schema<User> = objectSchema<User>({
  id: requiredString(36, 36),
  email: requiredString(3, 254),
  displayName: (value) => (typeof value === 'string' ? value : null),
  role: (value, path, issues) => {
    if (value !== 'student' && value !== 'admin') {
      issues.push({ path, message: 'Expected student or admin.' });
      return 'student';
    }
    return value;
  },
  status: (value, path, issues) => {
    if (value !== 'active' && value !== 'suspended') {
      issues.push({ path, message: 'Expected active or suspended.' });
      return 'active';
    }
    return value;
  },
  timezone: requiredString(1, 64),
  createdAt: requiredString(20, 40),
});

export const profileSchema: Schema<Profile> = objectSchema<Profile>({
  dailyGoalMinutes: (value, path, issues) => {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 5 || value > 240) {
      issues.push({ path, message: 'Expected an integer between 5 and 240.' });
      return 15;
    }
    return value;
  },
  preferredHskVersion: (value) => (typeof value === 'string' ? value : null),
});

export const publicConfigSchema: Schema<PublicConfig> = objectSchema<PublicConfig>({
  firebase: (value) => (value === null ? null : (value as PublicConfig['firebase'])),
  emailResetEnabled: (value) => value === true,
  aiAvailable: (value) => value === true,
});

export const roleSchema = optionalLiteral<UserRole>(['student', 'admin']);
