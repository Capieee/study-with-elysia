import { useEffect, useState, type FormEvent } from 'react';
import { AppShell } from '../components/AppShell';
import { StateNotice } from '../components/StateNotice';
import { BookIcon, SpinnerIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/apiClient';

interface Question {
  id: string;
  prompt_zh: string;
  option_a: string;
  option_b: string;
  option_c: string;
}
interface ExamResult {
  correctCount: number;
  totalQuestions: number;
  details: Array<{ questionId: string; correct: boolean; correctOption: string }>;
}

export function PracticePage() {
  const { getToken } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [source, setSource] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ExamResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getToken();
        const data = await apiRequest<{ items: Question[]; source: string }>('/exams/official-hsk1', { token });
        if (active) { setQuestions(data.items); setSource(data.source); }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Không thể tải đề thi.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [getToken]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (Object.keys(answers).length < questions.length) {
      setError('Vui lòng chọn đáp án cho mọi câu.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const token = await getToken();
      const res = await apiRequest<ExamResult>('/exams/official-hsk1/submit', {
        method: 'POST',
        token,
        body: { answers: questions.map((q) => answers[q.id]) },
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể nộp bài.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <header className="mb-6">
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Đề mẫu chính thức</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Luyện đọc HSK 1</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          {source || 'Đang tải nguồn đề…'} · Chấm điểm hoàn toàn phía máy chủ; không tự thêm giải thích hay bản dịch.
        </p>
      </header>

      {error && <div className="mb-5"><StateNotice tone="error">{error}</StateNotice></div>}
      {result && (
        <div className="mb-5">
          <StateNotice tone="success">
            Kết quả: <strong>{result.correctCount}/{result.totalQuestions}</strong> câu đúng · Lịch sử nộp bài đã được lưu.
          </StateNotice>
        </div>
      )}

      {loading ? (
        <div className="card flex items-center justify-center gap-2 p-8 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          <SpinnerIcon /> Đang tải đề…
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {questions.map((q, i) => {
            const detail = result?.details.find((d) => d.questionId === q.id);
            return (
              <fieldset key={q.id} className="card p-5">
                <legend className="sr-only">Câu {i + 1}</legend>
                <p className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>Câu {i + 1}/{questions.length}</p>
                <p lang="zh-Hans" className="mt-2 text-lg font-medium leading-relaxed">{q.prompt_zh}</p>
                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  {(['A', 'B', 'C'] as const).map((key) => {
                    const value = q[`option_${key.toLowerCase()}` as 'option_a' | 'option_b' | 'option_c'];
                    const selected = answers[q.id] === key;
                    const isCorrect = detail?.correctOption === key;
                    return (
                      <label
                        key={key}
                        className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm"
                        style={{
                          border: `1px solid ${isCorrect ? 'var(--color-success)' : selected ? 'var(--color-accent-strong)' : 'var(--color-border)'}`,
                          background: isCorrect ? '#EDF7F1' : selected ? 'var(--color-accent-soft)' : 'var(--color-surface)',
                        }}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={selected}
                          onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: key }))}
                        />
                        <span className="font-medium">{key}.</span>
                        <span lang="zh-Hans">{value}</span>
                      </label>
                    );
                  })}
                </div>
                {detail && (
                  <p className="mt-3 text-xs" style={{ color: detail.correct ? 'var(--color-success)' : 'var(--color-error)' }}>
                    {detail.correct ? 'Đúng' : `Chưa đúng · Đáp án chính thức: ${detail.correctOption}`}
                  </p>
                )}
              </fieldset>
            );
          })}
          <button type="submit" className="btn-primary sm:w-auto sm:min-w-44" disabled={submitting || Boolean(result)}>
            {submitting && <SpinnerIcon />}
            {result ? 'Đã nộp bài' : 'Nộp bài & xem kết quả'}
          </button>
          {!result && <p className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text-muted)' }}><BookIcon size={14} /> Tra từ chưa biết trong Từ điển.</p>}
        </form>
      )}
    </AppShell>
  );
}
