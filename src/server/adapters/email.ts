import { AppError } from '../lib/errors';

export interface EmailSender {
  readonly enabled: boolean;
  sendPasswordReset(to: string, resetLink: string): Promise<void>;
}

/**
 * Placeholder until §17 #5 is resolved (verified sending domain or approved
 * zero-domain provider). Never returns a fake success response.
 */
export function createEmailSender(): EmailSender {
  return {
    enabled: false,
    async sendPasswordReset(): Promise<void> {
      throw new AppError(
        503,
        'EMAIL_UNAVAILABLE',
        'Gửi email đặt lại mật khẩu chưa khả dụng. Vui lòng liên hệ quản trị viên.',
      );
    },
  };
}
