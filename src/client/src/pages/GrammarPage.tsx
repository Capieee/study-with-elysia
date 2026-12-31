import { useCallback, useEffect, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { StateNotice } from '../components/StateNotice';
import { BookIcon, SearchIcon, SpinnerIcon, StarIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { getGrammar, searchGrammar, setGrammarBookmark, type GrammarEntry } from '../lib/contentClient';

export function GrammarPage() {
  const { getToken } = useAuth();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [hskLevel, setHskLevel] = useState<number | undefined>();
  const [items, setItems] = useState<GrammarEntry[]>([]);
  const [selected, setSelected] = useState<GrammarEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => { setDebounced(query.trim()); }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      const res = await searchGrammar({ q: debounced, hskLevel }, token);
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải ngữ pháp.');
    } finally {
      setLoading(false);
    }
  }, [debounced, getToken, hskLevel]);

  useEffect(() => { void load(); }, [load]);

  const openDetail = async (entry: GrammarEntry) => {
    try {
      const token = await getToken();
      setSelected(await getGrammar(entry.id, token));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải chi tiết.');
    }
  };

  const toggleBookmark = async (entry: GrammarEntry) => {
    try {
      const token = await getToken();
      const next = !entry.isBookmarked;
      await setGrammarBookmark(entry.id, next, token);
      setItems((prev) => prev.map((i) => (i.id === entry.id ? { ...i, isBookmarked: next } : i)));
      setSelected((prev) => (prev && prev.id === entry.id ? { ...prev, isBookmarked: next } : prev));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu đánh dấu.');
    }
  };

  return (
    <AppShell>
      <header className="mb-6">
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Cấu trúc &amp; cách dùng</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Ngữ pháp tiếng Trung</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Trích <strong>HSK 3.0 语法大纲</strong> chính thức (CLEC, 2025-11) theo từng cấp độ. Chưa có bản dịch và ví dụ tiếng Việt được kiểm duyệt nên không tự thêm.
        </p>
      </header>

      <div className="card p-4 sm:p-5">
        <label htmlFor="grammar-q" className="mb-2 block text-sm font-medium">Tìm chủ điểm</label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }}>
              <SearchIcon size={18} />
            </span>
            <input
              id="grammar-q"
              className="input pl-10"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nhập 是, 吗, sở hữu…"
            />
          </div>
          <select
            aria-label="Lọc theo cấp độ HSK"
            className="input sm:w-40"
            value={hskLevel ?? ''}
            onChange={(e) => setHskLevel(e.target.value ? Number(e.target.value) : undefined)}
          >
            <option value="">Mọi cấp độ</option>
            {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>HSK {n}</option>)}
          </select>
        </div>
      </div>

      {error && <div className="mt-4"><StateNotice tone="error">{error}</StateNotice></div>}

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_320px]">
        <section>
          {loading ? (
            <div className="card flex items-center justify-center gap-2 p-8 text-sm" style={{ color: 'var(--color-text-muted)' }}>
              <SpinnerIcon /> Đang tải…
            </div>
          ) : items.length === 0 ? (
            <div className="card p-8 text-center text-sm" style={{ color: 'var(--color-text-muted)' }}>
              <BookIcon size={24} className="mx-auto mb-2" /> Không tìm thấy chủ điểm phù hợp.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {items.map((entry) => (
                <li key={entry.id} className="card flex items-start gap-3 p-4">
                  <button type="button" className="min-w-0 flex-1 text-left" onClick={() => void openDetail(entry)}>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-base font-semibold">{entry.title}</span>
                      {entry.hskLevel && <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>· HSK {entry.hskLevel}</span>}
                    </div>
                    <p lang="zh-Hans" className="mt-1 text-sm" style={{ color: 'var(--color-accent-strong)' }}>
                      {entry.structure}
                    </p>
                    <p className="mt-1 text-sm" style={{ color: 'var(--color-text-muted)' }}>{entry.usageVi}</p>
                  </button>
                  <button
                    type="button"
                    aria-label={entry.isBookmarked ? 'Bỏ đánh dấu' : 'Đánh dấu'}
                    aria-pressed={Boolean(entry.isBookmarked)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
                    style={{ color: entry.isBookmarked ? 'var(--color-accent-strong)' : 'var(--color-text-muted)' }}
                    onClick={() => void toggleBookmark(entry)}
                  >
                    <StarIcon size={18} filled={Boolean(entry.isBookmarked)} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          {selected ? (
            <div className="card p-5">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-semibold">{selected.title}</h2>
                <button type="button" className="btn-secondary min-h-10 px-3 text-sm" onClick={() => setSelected(null)}>Đóng</button>
              </div>
              <p lang="zh-Hans" className="mt-2 text-xl font-medium" style={{ color: 'var(--color-accent-strong)' }}>
                {selected.structure}
              </p>
              {selected.pinyin && <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{selected.pinyin}</p>}
              <p className="mt-3 text-sm leading-relaxed">{selected.usageVi}</p>
              {selected.examples && selected.examples.length > 0 && (
                <div className="mt-4 space-y-2.5">
                  <h3 className="text-sm font-semibold">Ví dụ</h3>
                  {selected.examples.map((ex) => (
                    <div key={ex.chinese} className="rounded-xl p-3" style={{ background: 'var(--color-surface-muted)' }}>
                      <p lang="zh-Hans" className="font-medium">{ex.chinese}</p>
                      <p className="text-sm" style={{ color: 'var(--color-accent-strong)' }}>{ex.pinyin}</p>
                      <p className="text-sm">{ex.vietnamese}</p>
                    </div>
                  ))}
                </div>
              )}
              {selected.commonMistakesVi && (
                <div className="mt-4"><h3 className="text-sm font-semibold">Lỗi thường gặp</h3><p className="mt-1 text-sm">{selected.commonMistakesVi}</p></div>
              )}
              {selected.comparisonVi && (
                <div className="mt-4"><h3 className="text-sm font-semibold">So sánh</h3><p className="mt-1 text-sm">{selected.comparisonVi}</p></div>
              )}
              <p className="mt-4 text-xs" style={{ color: 'var(--color-text-muted)' }}>
                Nguồn chính thức: HSK 3.0 考试大纲 · 语法大纲 (CLEC, 2025-11).
              </p>
            </div>
          ) : (
            <div className="card p-5 text-sm" style={{ color: 'var(--color-text-muted)' }}>
              Chọn một chủ điểm để xem ví dụ, lỗi thường gặp và so sánh.
            </div>
          )}
        </aside>
      </div>
    </AppShell>
  );
}
