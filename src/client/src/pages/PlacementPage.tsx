import { useEffect, useState, type FormEvent } from 'react';
import { AppShell } from '../components/AppShell';
import { StateNotice } from '../components/StateNotice';
import { SpinnerIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import {
  getLatestPlacement,
  getPlacementQuestions,
  submitPlacement,
} from '../lib/contentClient';
import type { PlacementQuestion, PlacementScore } from '../../../shared/placement';

export function PlacementPage() {
  const { getToken } = useAuth();
  const [questions, setQuestions] = useState<PlacementQuestion[]>([]);
  const [answers, setAnswers] = useState<Array<number | undefined>>([]);
  const [latest, setLatest] = useState<PlacementScore | null>(null);
  const [result, setResult] = useState<PlacementScore | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getToken();
        const [qs, prev] = await Promise.all([getPlacementQuestions(token), getLatestPlacement(token)]);
        if (active) { setQuestions(qs); setAnswers(Array(qs.length).fill(undefined)); setLatest(prev); }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Không thể tải câu hỏi.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [getToken]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (answers.some((a) => a === undefined)) {
      setError('Vui lòng chọn đáp án cho mọi câu hỏi.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const token = await getToken();
      const score = await submitPlacement(answers as number[], token);
      setResult(score);
      setLatest(score);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu kết quả.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <header className="mb-6">
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Bắt đầu đúng cấp độ</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Kiểm tra xếp lớp</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Gồm 6 câu tự biên để gợi ý cấp độ HSK 3.0 phù hợp: người mới bắt đầu từ HSK 1, người đã
          biết tiếng Trung có thể bắt đầu cao hơn. Kết quả được lưu trên máy chủ.
        </p>
      </header>

      {latest && !result && (
        <div className="mb-5">
          <StateNotice tone="info">
            Lần gần nhất: <strong>HSK {latest.recommendedLevel}</strong> ({latest.correctCount}/{latest.totalQuestions} câu đúng) · {latest.disclaimer}
          </StateNotice>
        </div>
      )}
      {error && <div className="mb-5"><StateNotice tone="error">{error}</StateNotice></div>}

      {loading ? (
        <div className="card flex items-center justify-center gap-2 p-8 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          <SpinnerIcon /> Đang tải câu hỏi…
        </div>
      ) : result ? (
        <section className="card p-6 sm:p-8">
          <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Cấp độ gợi ý cho bạn</p>
          <p className="mt-2 text-4xl font-semibold" style={{ color: 'var(--color-accent-strong)' }}>
            HSK {result.recommendedLevel}
          </p>
          <p className="mt-2 text-sm">
            Đúng {result.correctCount}/{result.totalQuestions} câu · Lưu lúc{' '}
            {new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(result.createdAt))}
          </p>
          <div className="mt-5"><StateNotice tone="info">{result.disclaimer}</StateNotice></div>
          <button type="button" className="btn-secondary mt-5" onClick={() => { setResult(null); setAnswers(Array(questions.length).fill(undefined)); }}>
            Làm lại
          </button>
        </section>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {questions.map((q, index) => (
            <fieldset key={q.id} className="card p-5">
              <legend className="sr-only">Câu {index + 1}</legend>
              <p className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>
                Câu {index + 1}/{questions.length} · Tham chiếu HSK {q.level}
              </p>
              <p lang="zh-Hans" className="mt-2 text-xl font-semibold">{q.prompt}</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {q.options.map((opt, optIndex) => (
                  <label
                    key={opt}
                    className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2"
                    style={{
                      border: `1px solid ${answers[index] === optIndex ? 'var(--color-accent-strong)' : 'var(--color-border)'}`,
                      background: answers[index] === optIndex ? 'var(--color-accent-soft)' : 'var(--color-surface)',
                    }}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[index] === optIndex}
                      onChange={() => setAnswers((prev) => prev.map((v, i) => (i === index ? optIndex : v)))}
                    />
                    <span lang="zh-Hans" className="text-base">{opt}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <button type="submit" className="btn-primary sm:w-auto sm:min-w-48" disabled={submitting}>
            {submitting && <SpinnerIcon />}
            {submitting ? 'Đang chấm…' : 'Xem cấp độ gợi ý'}
          </button>
        </form>
      )}
    </AppShell>
  );
}
