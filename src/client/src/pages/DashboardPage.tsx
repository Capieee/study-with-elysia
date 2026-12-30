import { useState, type FormEvent } from 'react';
import { AppShell } from '../components/AppShell';
import { StateNotice } from '../components/StateNotice';
import {
  BookIcon,
  CalendarIcon,
  ShieldIcon,
  SparkleIcon,
  SpinnerIcon,
  TargetIcon,
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';

const GOAL_OPTIONS = [5, 10, 15, 20, 30, 45, 60];

/** HSK 3.0 (2025 syllabus, 9 levels). Content is not yet published — informational only. */
const HSK_PATH = [
  { level: 'HSK 1', label: 'Khởi đầu', note: 'Chữ Hán cơ bản, Pinyin, thanh điệu' },
  { level: 'HSK 2', label: 'Nền tảng', note: 'Giao tiếp hằng ngày' },
  { level: 'HSK 3', label: 'Giao tiếp', note: 'Chủ đề quen thuộc' },
  { level: 'HSK 4', label: 'Tiến trung cấp', note: 'Đọc hiểu đoạn văn' },
  { level: 'HSK 5', label: 'Trung cấp', note: 'Diễn đạt ý tưởng phức tạp' },
  { level: 'HSK 6', label: 'Trung cao cấp', note: 'Học thuật & công việc' },
  { level: 'HSK 7–9', label: 'Nâng cao', note: 'Chuyên sâu theo HSK 3.0' },
];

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
          Xin chào, {session.user.displayName ?? 'bạn'}
        </h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Tài khoản của bạn đã được xác thực. Số liệu học tập sẽ xuất hiện khi các mô-đun tương ứng
          được kích hoạt — không có con số minh hoạ.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <section className="card p-5">
          <div className="flex items-center gap-2.5">
            <TargetIcon size={18} />
            <p className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
              Mục tiêu mỗi ngày
            </p>
          </div>
          <p className="mt-3 text-2xl font-semibold">{session.profile.dailyGoalMinutes} phút</p>
          <p className="mt-1 text-xs" style={{ color: 'var(--color-text-muted)' }}>
            Lưu trực tiếp trên máy chủ
          </p>
        </section>
        <section className="card p-5">
          <div className="flex items-center gap-2.5">
            <ShieldIcon size={18} />
            <p className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
              Vai trò tài khoản
            </p>
          </div>
          <p className="mt-3 text-2xl font-semibold">
            {session.user.role === 'admin' ? 'Quản trị viên' : 'Học viên'}
          </p>
          <p className="mt-1 text-xs" style={{ color: 'var(--color-text-muted)' }}>
            Xác thực phía máy chủ
          </p>
        </section>
        <section className="card p-5">
          <div className="flex items-center gap-2.5">
            <CalendarIcon size={18} />
            <p className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
              Ngày tham gia
            </p>
          </div>
          <p className="mt-3 text-2xl font-semibold">{formatDate(session.user.createdAt)}</p>
          <p className="mt-1 truncate text-xs" style={{ color: 'var(--color-text-muted)' }}>
            {session.user.email}
          </p>
        </section>
      </div>

      <section className="card mt-6 p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <TargetIcon size={20} />
          <h2 className="text-base font-semibold">Điều chỉnh mục tiêu học tập</h2>
        </div>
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
            {saving && <SpinnerIcon />}
            {saving ? 'Đang lưu…' : 'Lưu mục tiêu'}
          </button>
        </form>
        {message && (
          <div className="mt-4">
            <StateNotice tone={message.tone}>{message.text}</StateNotice>
          </div>
        )}
      </section>

      <section className="card mt-6 p-5 sm:p-6" aria-labelledby="learning-path-heading">
        <div className="flex items-center gap-2.5">
          <BookIcon size={20} />
          <h2 id="learning-path-heading" className="text-base font-semibold">
            Lộ trình HSK 3.0
          </h2>
        </div>
        <p className="mt-1.5 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          9 cấp theo giáo trình HSK 3.0 (2025). Khi nội dung mở, bài kiểm tra xếp lớp sẽ giúp người
          đã biết tiếng Trung vào đúng cấp độ, còn người mới bắt đầu từ HSK 1.
        </p>

        <ol className="mt-5 grid gap-3 sm:grid-cols-2">
          {HSK_PATH.map((item) => (
            <li
              key={item.level}
              className="flex items-start gap-3 rounded-xl px-3.5 py-3"
              style={{ background: 'var(--color-surface-muted)' }}
            >
              <span
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent-strong)' }}
                aria-hidden="true"
              >
                <BookIcon size={15} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold">
                  {item.level} <span className="font-normal" style={{ color: 'var(--color-text-muted)' }}>· {item.label}</span>
                </p>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--color-text-muted)' }}>
                  {item.note}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-5">
          <StateNotice tone="info">
            Nội dung bài học đang được biên soạn và kiểm duyệt chất lượng. Chưa có cấp độ nào mở;
            thanh tiến độ và chuỗi ngày học sẽ hiển thị khi có dữ liệu học tập thực.
          </StateNotice>
        </div>

        {config?.aiAvailable === false && (
          <div className="mt-4">
            <StateNotice tone="info">
              <span className="inline-flex items-center gap-2">
                <SparkleIcon size={16} />
                <span>Trợ lý Elysia: chưa khả dụng (chưa có nhà cung cấp được phê duyệt). Các tính năng học cốt lõi vẫn hoạt động độc lập.</span>
              </span>
            </StateNotice>
          </div>
        )}
      </section>
    </AppShell>
  );
}
