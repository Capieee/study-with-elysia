import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { Field } from '../components/Field';
import { StateNotice } from '../components/StateNotice';
import { UI_MESSAGES, useAuth } from '../context/AuthContext';
import { validateEmail } from '../lib/formValidation';

export function ForgotPasswordPage() {
  const { config, sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const emailError = validateEmail(email);
    if (emailError) {
      setError(emailError);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi email đặt lại mật khẩu.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Quên mật khẩu"
      subtitle="Khôi phục quyền truy cập vào tài khoản Study with Elysia."
    >
      {config?.emailResetEnabled !== true ? (
        <div className="space-y-5">
          <StateNotice tone="info">{UI_MESSAGES.emailResetUnavailable}</StateNotice>
          <Link to="/login" className="btn-secondary w-full text-center">
            Quay lại đăng nhập
          </Link>
        </div>
      ) : sent ? (
        <div className="space-y-5">
          <StateNotice tone="success">
            Nếu email này tồn tại, chúng tôi đã gửi liên kết đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.
          </StateNotice>
          <Link to="/login" className="btn-secondary w-full text-center">
            Quay lại đăng nhập
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && <StateNotice tone="error">{error}</StateNotice>}
          <Field
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="ban@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={error && email ? error : null}
            disabled={submitting}
            required
          />
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Đang gửi…' : 'Gửi liên kết đặt lại'}
          </button>
          <p className="text-center text-sm">
            <Link to="/login" className="link">Quay lại đăng nhập</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
