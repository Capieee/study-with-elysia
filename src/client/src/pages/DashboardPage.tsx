import { useState, type FormEvent } from 'react';
import { AppShell } from '../components/AppShell';
import { StateNotice } from '../components/StateNotice';
import { useAuth } from '../context/AuthContext';

const GOAL_OPTIONS = [5, 10, 15, 20, 30, 45, 60];

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(iso));
}

export function DashboardPage() {
  const { session, config, updateProfileInfo } = useAuth();
  const [goal, setGoal] = useState<number>(session?.profile.dailyGoalMinutes ?? 15);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  if (!session) return null;

  const handleSaveGoal = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await updateProfileInfo({ dailyGoalMinutes: goal });
      setMessage({ tone: 'success', text: 'Đã lưu mục tiêu học tập.' });
    } catch (err) {
      setMessage({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Không thể lưu mục tiêu.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <header className="mb-8">
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Tổng quan học tập
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          Xin chào, {session.user.displayName ?? 'bạn'} 👋
        </h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Đây là nền tảng tài khoản đã được xác thực. Số liệu học tập sẽ xuất hiện khi các mô-đun
          tương ứng được kích hoạt — không có con số minh hoạ.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <section className="card p-5">
          <p className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
            Mục tiêu mỗi ngày
          </p>
          <p className="mt-2 text-2xl font-semibold">{session.profile.dailyGoalMinutes} phút</p>
          <p className="mt-1 text-xs" style={{ color: 'var(--color-text-muted)' }}>
            Lưu trực tiếp trên máy chủ
          </p>
        </section>
        <section className="card p-5">
          <p className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
            Vai trò tài khoản
          </p>
          <p className="mt-2 text-2xl font-semibold">
            {session.user.role === 'admin' ? 'Quản trị viên' : 'Học viên'}
          </p>
          <p className="mt-1 text-xs" style={{ color: 'var(--color-text-muted)' }}>
            Xác thực phía máy chủ
          </p>
        </section>
        <section className="card p-5">
          <p className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
            Ngày tham gia
          </p>
          <p className="mt-2 text-2xl font-semibold">{formatDate(session.user.createdAt)}</p>
          <p className="mt-1 text-xs" style={{ color: 'var(--color-text-muted)' }}>
            {session.user.email}
          </p>
        </section>
      </div>

      <section className="card mt-6 p-5 sm:p-6">
        <h2 className="text-base font-semibold">Điều chỉnh mục tiêu học tập</h2>
        <p className="mt-1 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Chọn thời gian học mỗi ngày để thiết lập nhịp ôn tập phù hợp.
        </p>
        <form onSubmit={handleSaveGoal} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="sm:w-56">
            <label htmlFor="dailyGoal" className="mb-1.5 block text-sm font-medium">
              Phút / ngày
            </label>
            <select
              id="dailyGoal"
              className="input"
              value={goal}
              onChange={(e) => setGoal(Number(e.target.value))}
              disabled={saving}
            >
              {GOAL_OPTIONS.map((minutes) => (
                <option key={minutes} value={minutes}>{minutes} phút</option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn-primary sm:w-auto sm:min-w-40" disabled={saving}>
            {saving ? 'Đang lưu…' : 'Lưu mục tiêu'}
          </button>
        </form>
        {message && (
          <div className="mt-4">
            <StateNotice tone={message.tone}>{message.text}</StateNotice>
          </div>
        )}
      </section>

      <section className="card mt-6 p-5 sm:p-6">
        <h2 className="text-base font-semibold">Lộ trình học tập</h2>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
          Các mô-đun khoá học HSK, từ vựng, ngữ pháp, thẻ ghi nhớ, bài tập và phân tích tiến độ
          sẽ được xây dựng lần lượt theo lộ trình đã duyệt. Chưa có dữ liệu học tập nào được ghi
          nhận, nên không có thống kê hoặc chuỗi ngày học được hiển thị.
        </p>
        {config?.aiAvailable === false && (
          <div className="mt-4">
            <StateNotice tone="info">
              Trợ lý Elysia: chưa khả dụng (chưa có nhà cung cấp được phê duyệt). Các tính năng học
              cốt lõi vẫn hoạt động độc lập.
            </StateNotice>
          </div>
        )}
      </section>
    </AppShell>
  );
}
