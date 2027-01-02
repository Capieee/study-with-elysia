import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { StateNotice } from '../components/StateNotice';
import { BookIcon, CalendarIcon, SparkleIcon, SpinnerIcon, StarIcon, TargetIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/apiClient';

interface DashboardData {
  metrics: {
    totalReviews: number;
    dueNow: number;
    retentionPercent: number | null;
    reviewedWords: number;
    favoritesCount: number;
  };
  recentReviews: Array<{ rating: number; reviewedAt: string; simplified: string; pinyin: string }>;
  definitions: Record<string, string>;
}

export function DashboardPage() {
  const { session, updateProfileInfo, getToken } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [goal, setGoal] = useState<number>(session?.profile.dailyGoalMinutes ?? 15);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getToken();
        const res = await apiRequest<DashboardData>('/dashboard', { token });
        if (active) setData(res);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Không thể tải tiến độ.');
      }
    })();
    return () => { active = false; };
  }, [getToken]);

  if (!session) return null;

  const handleSaveGoal = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await updateProfileInfo({ dailyGoalMinutes: goal });
      setMessage({ tone: 'success', text: 'Đã lưu mục tiêu học tập.' });
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'Không thể lưu mục tiêu.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <img src="/elysia_icon.jpg" alt="" aria-hidden="true" width={56} height={56} className="h-14 w-14 rounded-2xl object-cover ring-2" style={{ '--tw-ring-color': 'var(--color-accent-soft)' } as CSSProperties} />
          <div>
            <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Tổng quan học tập</p>
            <h1 className="mt-0.5 text-2xl font-semibold tracking-tight sm:text-3xl">
              Xin chào, {session.user.displayName ?? 'bạn'}
            </h1>
          </div>
        </div>
      </header>

      {error && <StateNotice tone="error">{error}</StateNotice>}

      <section className="card p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <TargetIcon size={20} />
          <h2 className="text-base font-semibold">Nhịp học của bạn</h2>
        </div>
        <p className="mt-1 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Mục tiêu mỗi ngày · {session.profile.dailyGoalMinutes} phút
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="sm:w-48">
            <label htmlFor="dailyGoal" className="mb-1.5 block text-sm font-medium">Phút / ngày</label>
            <select id="dailyGoal" className="input" value={goal} onChange={(e) => setGoal(Number(e.target.value))} disabled={saving}>
              {[5, 10, 15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} phút</option>)}
            </select>
          </div>
          <button type="button" className="btn-primary sm:w-auto sm:min-w-40" onClick={handleSaveGoal} disabled={saving}>
            {saving && <SpinnerIcon />}
            {saving ? 'Đang lưu…' : 'Lưu mục tiêu'}
          </button>
        </div>
        {message && <div className="mt-4"><StateNotice tone={message.tone}>{message.text}</StateNotice></div>}
      </section>

      <section className="mt-6" aria-label="Số liệu học tập đã lưu">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold">Tiến độ thực tế</h2>
          {!data && <SpinnerIcon size={16} />}
        </div>
        {data ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <MetricCard icon={<TargetIcon size={18} />} label="Thẻ đến hạn" value={String(data.metrics.dueNow)} />
              <MetricCard icon={<BookIcon size={18} />} label="Từ đã ôn" value={String(data.metrics.reviewedWords)} />
              <MetricCard icon={<SparkleIcon size={18} />} label="Lượt ôn" value={String(data.metrics.totalReviews)} />
              <MetricCard icon={<CalendarIcon size={18} />} label="Tỷ lệ nhớ" value={data.metrics.retentionPercent === null ? '—' : `${data.metrics.retentionPercent}%`} />
              <MetricCard icon={<StarIcon size={18} />} label="Từ yêu thích" value={String(data.metrics.favoritesCount)} />
            </div>
            <p className="mt-3 text-xs leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
              {Object.values(data.definitions).join(' ')} Chưa có số liệu chuỗi ngày học/thời gian học vì chưa ghi nhận đủ dữ liệu — không hiển thị số giả.
            </p>

            {data.recentReviews.length > 0 ? (
              <div className="card mt-5 p-5">
                <h3 className="text-sm font-semibold">Lượt ôn gần đây</h3>
                <ul className="mt-3 divide-y" style={{ borderColor: 'var(--color-border)' }}>
                  {data.recentReviews.map((r, i) => (
                    <li key={`${r.reviewedAt}-${i}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <span><span lang="zh-Hans" className="font-medium">{r.simplified}</span> · {r.pinyin}</span>
                      <span style={{ color: r.rating >= 3 ? 'var(--color-success)' : 'var(--color-warning)' }}>
                        {r.rating >= 3 ? 'Đã nhớ' : 'Cần ôn lại'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="card mt-5 p-6 text-sm" style={{ color: 'var(--color-text-muted)' }}>
                Bạn chưa có lượt ôn nào. Bắt đầu với bộ thẻ HSK 1 chính thức để thấy tiến độ thực tế tại đây.
              </div>
            )}
          </>
        ) : !error ? (
          <div className="card p-8 text-center text-sm" style={{ color: 'var(--color-text-muted)' }}><SpinnerIcon /> Đang tải tiến độ…</div>
        ) : null}
      </section>

      <section className="card mt-6 p-5 sm:p-6">
        <h2 className="text-base font-semibold">Tiếp tục học</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Link to="/courses" className="btn-secondary">Lộ trình HSK 3.0</Link>
          <Link to="/dictionary" className="btn-secondary">Tra từ điển</Link>
          <Link to="/flashcards" className="btn-secondary">Ôn thẻ ghi nhớ</Link>
        </div>
      </section>
    </AppShell>
  );
}

function MetricCard({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2.5" style={{ color: 'var(--color-text-muted)' }}>
        {icon}
        <p className="text-xs font-medium uppercase tracking-wide">{label}</p>
      </div>
      <p className="mt-3 text-2xl font-semibold">{value}</p>
    </div>
  );
}
