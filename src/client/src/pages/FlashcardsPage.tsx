import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AppShell } from '../components/AppShell';
import { StateNotice } from '../components/StateNotice';
import { BookIcon, SpinnerIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/apiClient';

interface Deck {
  id: string;
  name: string;
  hsk_level: number | null;
  card_count: number;
  due_count: number;
}
interface Card {
  id: string;
  simplified: string;
  pinyin: string;
  vietnamese_meaning: string | null;
  interval_days: number;
}
interface Stats {
  totalReviews: number;
  retentionPercent: number | null;
  dueNow: number;
  definition: string;
}

const RATINGS = [
  { value: 1, label: 'Quên', tone: 'var(--color-error)' },
  { value: 2, label: 'Khó', tone: 'var(--color-warning)' },
  { value: 3, label: 'Tốt', tone: 'var(--color-accent-strong)' },
  { value: 4, label: 'Dễ', tone: 'var(--color-success)' },
];

function speakChinese(text: string): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'zh-CN';
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
  return true;
}

export function FlashcardsPage() {
  const { getToken } = useAuth();
  const [decks, setDecks] = useState<Deck[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [name, setName] = useState('HSK 1 · Từ vựng chính thức');
  const [level, setLevel] = useState(1);
  const [activeDeck, setActiveDeck] = useState<string | null>(null);
  const [queue, setQueue] = useState<Card[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ttsUnsupported, setTtsUnsupported] = useState(false);

  const load = useCallback(async () => {
    try {
      const token = await getToken();
      const [d, s] = await Promise.all([
        apiRequest<{ items: Deck[] }>('/flashcards/decks', { token }),
        apiRequest<Stats>('/flashcards/stats', { token }),
      ]);
      setDecks(d.items);
      setStats(s);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải thẻ ghi nhớ.');
    } finally {
      setBusy(false);
    }
  }, [getToken]);

  useEffect(() => { void load(); }, [load]);

  const startDue = async (deckId: string | null) => {
    setBusy(true);
    setError(null);
    try {
      const token = await getToken();
      const res = await apiRequest<{ items: Card[] }>(
        `/flashcards/due${deckId ? `?deckId=${encodeURIComponent(deckId)}` : ''}`,
        { token },
      );
      setActiveDeck(deckId);
      setQueue(res.items);
      setFlipped(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải thẻ cần ôn.');
    } finally {
      setBusy(false);
    }
  };

  const createDeck = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const token = await getToken();
      const created = await apiRequest<{ id: string; cardCount: number }>('/flashcards/decks', {
        method: 'POST',
        token,
        body: { name: name.trim(), hskLevel: level },
      });
      await load();
      await startDue(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo bộ thẻ.');
      setBusy(false);
    }
  };

  const rate = async (rating: number) => {
    const card = queue[0];
    if (!card) return;
    try {
      const token = await getToken();
      await apiRequest(`/flashcards/${encodeURIComponent(card.id)}/review`, {
        method: 'POST',
        token,
        body: { rating },
      });
      setQueue((prev) => prev.slice(1));
      setFlipped(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu lượt ôn.');
    }
  };

  const current = queue[0];

  return (
    <AppShell>
      <header className="mb-6">
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Ôn tập ngắt quãng (SM-2)</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Thẻ ghi nhớ</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Từ vựng lấy từ HSK 3.0 考试大纲 chính thức. Lịch ôn do máy chủ tính từ lịch sử ôn tập;
          phát âm dùng giọng zh-CN của trình duyệt (không tải audio bên ngoài).
        </p>
      </header>

      {error && <div className="mb-5"><StateNotice tone="error">{error}</StateNotice></div>}
      {ttsUnsupported && (
        <div className="mb-5"><StateNotice tone="info">Trình duyệt này không hỗ trợ phát âm zh-CN.</StateNotice></div>
      )}

      {stats && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="card p-4"><p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Đến hạn</p><p className="mt-1 text-2xl font-semibold">{stats.dueNow}</p></div>
          <div className="card p-4"><p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Lượt ôn đã lưu</p><p className="mt-1 text-2xl font-semibold">{stats.totalReviews}</p></div>
          <div className="card p-4"><p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Tỷ lệ nhớ</p><p className="mt-1 text-2xl font-semibold">{stats.retentionPercent === null ? '—' : `${stats.retentionPercent}%`}</p></div>
        </div>
      )}
      {stats && <p className="mt-2 text-xs" style={{ color: 'var(--color-text-muted)' }}>{stats.definition}</p>}

      <section className="card mt-6 p-5">
        <h2 className="text-base font-semibold">Tạo bộ thẻ từ từ vựng chính thức</h2>
        <form onSubmit={createDeck} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="deck-name" className="mb-1.5 block text-sm font-medium">Tên bộ thẻ</label>
            <input id="deck-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
          </div>
          <div className="sm:w-36">
            <label htmlFor="deck-level" className="mb-1.5 block text-sm font-medium">Cấp HSK</label>
            <select id="deck-level" className="input" value={level} onChange={(e) => setLevel(Number(e.target.value))}>
              {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>HSK {n}</option>)}
            </select>
          </div>
          <button type="submit" className="btn-primary sm:w-auto sm:min-w-40" disabled={busy}>Tạo &amp; ôn</button>
        </form>
      </section>

      {decks.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-3 text-base font-semibold">Bộ thẻ của bạn</h2>
          <ul className="space-y-2">
            {decks.map((d) => (
              <li key={d.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="text-sm font-semibold">{d.name}</p>
                  <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                    {d.card_count} thẻ · {d.due_count} đến hạn {d.hsk_level ? `· HSK ${d.hsk_level}` : ''}
                  </p>
                </div>
                <button type="button" className="btn-secondary" onClick={() => void startDue(d.id)} disabled={busy}>
                  Ôn ngay
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {busy && <div className="card mt-6 flex items-center justify-center gap-2 p-8 text-sm" style={{ color: 'var(--color-text-muted)' }}><SpinnerIcon /> Đang tải…</div>}

      {!busy && activeDeck !== null && (
        <section className="card mt-6 p-6 sm:p-8" aria-label="Phiên ôn tập">
          {current ? (
            <>
              <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                Còn {queue.length} thẻ đến hạn · Chu kỳ hiện tại: {current.interval_days} ngày
              </p>
              <div className="mt-5 min-h-44 rounded-xl p-6 text-center" style={{ background: 'var(--color-surface-muted)' }}>
                <p lang="zh-Hans" className="text-4xl font-semibold">{current.simplified}</p>
                <button
                  type="button"
                  className="btn-secondary mt-4"
                  onClick={() => {
                    if (!speakChinese(current.simplified)) setTtsUnsupported(true);
                  }}
                >
                  Phát âm (zh-CN)
                </button>
                {flipped && (
                  <div className="mt-5 border-t pt-4" style={{ borderColor: 'var(--color-border)' }}>
                    <p className="text-lg font-medium" style={{ color: 'var(--color-accent-strong)' }}>{current.pinyin}</p>
                    <p className="mt-1 text-base">{current.vietnamese_meaning ?? 'Chưa có nghĩa tiếng Việt đối chiếu'}</p>
                  </div>
                )}
              </div>
              {!flipped ? (
                <button type="button" className="btn-primary mt-5" onClick={() => setFlipped(true)}>Lật thẻ</button>
              ) : (
                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {RATINGS.map((r) => (
                    <button key={r.value} type="button" className="btn-secondary" onClick={() => void rate(r.value)}>
                      <span style={{ color: r.tone }}>●</span> {r.label}
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="text-center text-sm" style={{ color: 'var(--color-text-muted)' }}>
              <BookIcon size={24} className="mx-auto mb-2" />
              Đã hoàn thành các thẻ đến hạn. Lần ôn tiếp theo sẽ do máy chủ tính toán.
            </div>
          )}
        </section>
      )}
    </AppShell>
  );
}
