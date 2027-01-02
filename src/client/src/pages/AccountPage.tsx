import { useState, type FormEvent } from 'react';
import { AppShell } from '../components/AppShell';
import { Field, PasswordField } from '../components/Field';
import { StateNotice } from '../components/StateNotice';
import { LockIcon, SpinnerIcon, UserIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import {
  validateDisplayName,
  validatePassword,
} from '../lib/formValidation';

const TIMEZONES = [
  { value: 'Asia/Ho_Chi_Minh', label: 'Việt Nam (Asia/Ho_Chi_Minh)' },
  { value: 'Asia/Shanghai', label: 'Trung Quốc (Asia/Shanghai)' },
  { value: 'UTC', label: 'UTC' },
];

export function AccountPage() {
  const { session, updateProfileInfo, changePassword } = useAuth();
  const [displayName, setDisplayName] = useState(session?.user.displayName ?? '');
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(
    session?.profile.dailyGoalMinutes ?? 15,
  );
  const [timezone, setTimezone] = useState(session?.user.timezone ?? 'Asia/Ho_Chi_Minh');
  const [profileFeedback, setProfileFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string | undefined>>({});
  const [passwordFeedback, setPasswordFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  if (!session) return null;

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    const nameError = validateDisplayName(displayName);
    if (nameError) {
      setProfileFeedback({ tone: 'error', text: nameError });
      return;
    }
    setSavingProfile(true);
    setProfileFeedback(null);
    try {
      await updateProfileInfo({
        displayName: displayName.trim() || undefined,
        dailyGoalMinutes,
        timezone,
      });
      setProfileFeedback({ tone: 'success', text: 'Đã cập nhật hồ sơ.' });
    } catch (err) {
      setProfileFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Không thể cập nhật hồ sơ.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (event: FormEvent) => {
    event.preventDefault();
    const errors = {
      currentPassword: currentPassword ? undefined : 'Vui lòng nhập mật khẩu hiện tại.',
      newPassword: validatePassword(newPassword, 'Mật khẩu mới') ?? undefined,
      confirmPassword:
        confirmPassword !== newPassword ? 'Mật khẩu xác nhận không khớp.' : undefined,
    };
    setPasswordErrors(errors);
    if (Object.values(errors).some(Boolean)) return;

    setSavingPassword(true);
    setPasswordFeedback(null);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFeedback({ tone: 'success', text: 'Đã đổi mật khẩu thành công.' });
    } catch (err) {
      setPasswordFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Không thể đổi mật khẩu.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <AppShell>
      <header className="mb-8">
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Cài đặt cá nhân</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Tài khoản</h1>
      </header>

      <section className="card p-5 sm:p-6">
        <h2 className="flex items-center gap-2.5 text-base font-semibold">
          <UserIcon size={19} /> Thông tin hồ sơ
        </h2>
        <p className="mt-1 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Email: {session.user.email} · Vai trò: {session.user.role}
        </p>
        <form onSubmit={handleSaveProfile} noValidate className="mt-5 space-y-4">
          <Field
            label="Tên hiển thị"
            name="displayName"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            disabled={savingProfile}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="goalMinutes" className="block text-sm font-medium">
                Mục tiêu mỗi ngày (phút)
              </label>
              <input
                id="goalMinutes"
                type="number"
                min={5}
                max={240}
                className="input"
                value={dailyGoalMinutes}
                onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
                disabled={savingProfile}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="timezone" className="block text-sm font-medium">
                Múi giờ
              </label>
              <select
                id="timezone"
                className="input"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                disabled={savingProfile}
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz.value} value={tz.value}>{tz.label}</option>
                ))}
              </select>
            </div>
          </div>
          <button type="submit" className="btn-primary sm:w-auto sm:min-w-40" disabled={savingProfile}>
            {savingProfile && <SpinnerIcon />}
            {savingProfile ? 'Đang lưu…' : 'Lưu thay đổi'}
          </button>
          {profileFeedback && (
            <StateNotice tone={profileFeedback.tone}>{profileFeedback.text}</StateNotice>
          )}
        </form>
      </section>

      <section className="card mt-6 p-5 sm:p-6">
        <h2 className="flex items-center gap-2.5 text-base font-semibold">
          <LockIcon size={19} /> Đổi mật khẩu
        </h2>
        <p className="mt-1 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Mật khẩu được xử lý an toàn bởi dịch vụ xác thực; ứng dụng không lưu mật khẩu.
        </p>
        <form onSubmit={handleChangePassword} noValidate className="mt-5 space-y-4">
          <PasswordField
            label="Mật khẩu hiện tại"
            name="currentPassword"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            onBlur={() => setPasswordErrors((prev) => ({
              ...prev,
              currentPassword: currentPassword ? undefined : 'Vui lòng nhập mật khẩu hiện tại.',
            }))}
            error={passwordErrors.currentPassword}
            disabled={savingPassword}
            required
          />
          <PasswordField
            label="Mật khẩu mới"
            name="newPassword"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            onBlur={() => setPasswordErrors((prev) => ({
              ...prev,
              newPassword: validatePassword(newPassword, 'Mật khẩu mới') ?? undefined,
            }))}
            error={passwordErrors.newPassword}
            disabled={savingPassword}
            required
          />
          <PasswordField
            label="Xác nhận mật khẩu mới"
            name="confirmPassword"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            onBlur={() => setPasswordErrors((prev) => ({
              ...prev,
              confirmPassword: confirmPassword !== newPassword ? 'Mật khẩu xác nhận không khớp.' : undefined,
            }))}
            error={passwordErrors.confirmPassword}
            disabled={savingPassword}
            required
          />
          <button type="submit" className="btn-primary sm:w-auto sm:min-w-40" disabled={savingPassword}>
            {savingPassword && <SpinnerIcon />}
            {savingPassword ? 'Đang cập nhật…' : 'Cập nhật mật khẩu'}
          </button>
          {passwordFeedback && (
            <StateNotice tone={passwordFeedback.tone}>{passwordFeedback.text}</StateNotice>
          )}
        </form>
      </section>
    </AppShell>
  );
}
