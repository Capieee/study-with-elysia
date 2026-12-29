import { z } from 'zod';

export const userRoleSchema = z.enum(['student', 'admin']);
export const userStatusSchema = z.enum(['active', 'suspended']);

export const userSchema = z.object({
  id: z.string().uuid(),
  email: z.email(),
  displayName: z.string().min(1).max(80).nullable(),
  role: userRoleSchema,
  status: userStatusSchema,
  timezone: z.string().min(1).max(64),
  createdAt: z.string().datetime(),
});

export const profileSchema = z.object({
  dailyGoalMinutes: z.number().int().min(5).max(240),
  preferredHskVersion: z.string().max(32).nullable(),
});

export const sessionRequestSchema = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
});

export const profilePatchSchema = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
  dailyGoalMinutes: z.number().int().min(5).max(240).optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
}).refine((value) => Object.keys(value).length > 0, {
  message: 'At least one field is required.',
});

export const publicConfigSchema = z.object({
  firebase: z.object({
    apiKey: z.string(),
    authDomain: z.string(),
    projectId: z.string(),
    appId: z.string(),
  }).nullable(),
  emailResetEnabled: z.boolean(),
  aiAvailable: z.boolean(),
});

export type User = z.infer<typeof userSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type SessionRequest = z.infer<typeof sessionRequestSchema>;
export type ProfilePatch = z.infer<typeof profilePatchSchema>;
export type PublicConfig = z.infer<typeof publicConfigSchema>;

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
