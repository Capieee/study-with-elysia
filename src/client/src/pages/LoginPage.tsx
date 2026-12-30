import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { Field, PasswordField } from '../components/Field';
import { StateNotice } from '../components/StateNotice';
import { SpinnerIcon } from '../components/Icons';
import { UI_MESSAGES, useAuth } from '../context/AuthContext';
import { validateEmail, validatePassword } from '../lib/formValidation';

export function LoginPage() {
  const { signIn, status, errorMessage, dismissError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  if (status === 'authenticated') return <Navigate to="/" replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    dismissError();
    const nextErrors = {
      email: validateEmail(email) ?? undefined,
      password: validatePassword(password) ?? undefined,
    };
    setErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) return;

    setSubmitting(true);
    try {
      await signIn(email, password);
    } catch {
      // Firebase/auth error is displayed from AuthContext.errorMessage.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Chào mừng trở lại"
      subtitle="Đăng nhập tiếp hành trình học tiếng Trung của bạn."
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
          autoComplete="current-password"
          placeholder="Nhập mật khẩu"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onBlur={() => setErrors((prev) => ({ ...prev, password: validatePassword(password) ?? undefined }))}
          error={errors.password}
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
          {submitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
        <span style={{ color: 'var(--color-text-muted)' }}>Chưa có tài khoản?</span>
        <div className="flex items-center gap-4">
          <Link to="/forgot-password" className="link">Quên mật khẩu?</Link>
          <Link to="/register" className="link">Đăng ký</Link>
        </div>
      </div>
    </AuthLayout>
  );
}
