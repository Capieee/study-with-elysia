import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { Field, PasswordField } from '../components/Field';
import { StateNotice } from '../components/StateNotice';
import { SpinnerIcon } from '../components/Icons';
import { UI_MESSAGES, useAuth } from '../context/AuthContext';
import {
  validateDisplayName,
  validateEmail,
  validatePassword,
} from '../lib/formValidation';

export function RegisterPage() {
  const { register, status, errorMessage, dismissError } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = useState(false);

  if (status === 'authenticated') return <Navigate to="/" replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    dismissError();
    const nextErrors = {
      displayName: validateDisplayName(displayName) ?? undefined,
      email: validateEmail(email) ?? undefined,
      password: validatePassword(password) ?? undefined,
      confirmPassword:
        confirmPassword !== password ? 'Mật khẩu xác nhận không khớp.' : undefined,
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      await register(email, password, displayName.trim() || undefined);
    } catch {
      // AuthContext surfaces the server/auth error.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Tạo tài khoản"
      subtitle="Bắt đầu học tiếng Trung theo lộ trình phù hợp với bạn."
    >
      {status === 'unconfigured' && (
        <div className="mb-5">
          <StateNotice tone="info">{UI_MESSAGES.firebaseUnconfigured}</StateNotice>
        </div>
      )}
      {errorMessage && (
        <div className="mb-5">
          <StateNotice tone="error">{errorMessage}</StateNotice>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field
          label="Tên hiển thị (tuỳ chọn)"
          name="displayName"
          autoComplete="name"
          placeholder="Ví dụ: Lan Anh"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          error={errors.displayName}
          disabled={submitting || status === 'unconfigured'}
        />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="ban@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setErrors((prev) => ({ ...prev, email: validateEmail(email) ?? undefined }))}
          error={errors.email}
          disabled={submitting || status === 'unconfigured'}
          required
        />
        <PasswordField
          label="Mật khẩu"
          name="password"
          autoComplete="new-password"
          placeholder="Tối thiểu 6 ký tự"
          hint="Nên dùng mật khẩu dài, không trùng với nơi khác."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onBlur={() => setErrors((prev) => ({ ...prev, password: validatePassword(password) ?? undefined }))}
          error={errors.password}
          disabled={submitting || status === 'unconfigured'}
          required
        />
        <PasswordField
          label="Xác nhận mật khẩu"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Nhập lại mật khẩu"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          onBlur={() => setErrors((prev) => ({
            ...prev,
            confirmPassword: confirmPassword !== password ? 'Mật khẩu xác nhận không khớp.' : undefined,
          }))}
          error={errors.confirmPassword}
          disabled={submitting || status === 'unconfigured'}
          required
        />
        <button
          type="submit"
          className="btn-primary mt-2"
          disabled={submitting || status === 'unconfigured'}
          aria-busy={submitting}
        >
          {submitting && <SpinnerIcon />}
          {submitting ? 'Đang tạo tài khoản…' : 'Đăng ký'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm" style={{ color: 'var(--color-text-muted)' }}>
        Đã có tài khoản? <Link to="/login" className="link">Đăng nhập</Link>
      </p>
    </AuthLayout>
  );
}
