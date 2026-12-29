import type { SessionPayload } from '../../shared/contracts';
import type { UserRepository } from '../db/repository';
import { AppError } from '../lib/errors';
import type { VerifiedFirebaseClaims } from './firebaseVerifier';

export interface ResolveSessionOptions {
  displayName?: string;
  now?: () => string;
  ipHash?: string | null;
}

/**
 * Resolves or provisions the application user for a verified Firebase identity.
 * Role and status always come from server-side storage, never from the client.
 */
export async function resolveSession(
  repo: UserRepository,
  claims: VerifiedFirebaseClaims,
  options: ResolveSessionOptions = {},
): Promise<{ session: SessionPayload; isNew: boolean }> {
  const now = options.now ?? (() => new Date().toISOString());
  const existing = await repo.findByFirebaseUid(claims.uid);

  if (existing) {
    if (existing.status !== 'active') {
      throw new AppError(403, 'ACCOUNT_SUSPENDED', 'Tài khoản đã bị tạm ngưng.');
    }
    const profile = await repo.getProfile(existing.id);
    if (!profile) {
      throw new AppError(500, 'PROFILE_MISSING', 'Hồ sơ người dùng không tồn tại.');
    }
    await repo.recordAuthEvent({
      userId: existing.id,
      eventType: 'sign_in',
      ipHash: options.ipHash ?? null,
      createdAt: now(),
    });
    return { session: { user: existing, profile }, isNew: false };
  }

  if (!claims.email) {
    throw new AppError(401, 'EMAIL_REQUIRED', 'Tài khoản cần có email để đăng ký.');
  }
  const normalizedEmail = claims.email.toLowerCase();
  const conflict = await repo.findByEmail(normalizedEmail);
  if (conflict) {
    throw new AppError(
      409,
      'EMAIL_CONFLICT',
      'Email này đã được liên kết với một tài khoản khác.',
    );
  }

  const timestamp = now();
  const id = crypto.randomUUID();
  const fallbackName = normalizedEmail.split('@')[0]?.slice(0, 80) ?? null;
  const displayName = options.displayName?.trim() || fallbackName;

  const user = await repo.createUser({
    id,
    firebaseUid: claims.uid,
    email: normalizedEmail,
    displayName,
    createdAt: timestamp,
  });
  const profile = await repo.createProfile(id, timestamp);
  await repo.recordAuthEvent({
    userId: id,
    eventType: 'register',
    ipHash: options.ipHash ?? null,
    createdAt: timestamp,
  });

  return { session: { user, profile }, isNew: true };
}
