import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AppShell } from '../components/AppShell';
import { StateNotice } from '../components/StateNotice';
import { BookIcon, SearchIcon, SpinnerIcon, StarIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { getSearchHistory, searchDictionary, setFavorite } from '../lib/contentClient';
import type { Paginated, VocabularyEntry } from '../../../shared/content';

const PAGE_SIZE = 20;

function SourceBadge({ entry }: { entry: VocabularyEntry }) {
  return (
    <span
      className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium"
      style={{
        background: entry.source === 'self_authored' ? 'var(--color-accent-soft)' : 'var(--color-surface-muted)',
        color: entry.source === 'self_authored' ? 'var(--color-accent-strong)' : 'var(--color-text-muted)',
      }}
    >
      {entry.source === 'self_authored' ? 'Bài học tự biên' : 'CVDICT'}
    </span>
  );
}

export function DictionaryPage() {
  const { getToken } = useAuth();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [hskLevel, setHskLevel] = useState<number | undefined>(undefined);
  const [source, setSource] = useState<'self_authored' | 'cvdict_starter' | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [result, setResult] = useState<Paginated<VocabularyEntry> | null>(null);
  const [selected, setSelected] = useState<VocabularyEntry | null>(null);
  const [history, setHistory] = useState<Array<{ id: string; query: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      const data = await searchDictionary(
        { q: debounced, page, limit: PAGE_SIZE, hskLevel, source },
        token,
      );
      setResult(data);
      if (debounced) {
        const h = await getSearchHistory(token);
        setHistory(h.items.slice(0, 5));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải từ điển.');
    } finally {
      setLoading(false);
    }
  }, [debounced, getToken, hskLevel, page, source]);

  useEffect(() => { void load(); }, [load]);

  const toggleFavorite = async (entry: VocabularyEntry) => {
    try {
      const token = await getToken();
      const next = !entry.isFavorite;
      await setFavorite(entry.id, next, token);
      const patch = (e: VocabularyEntry) => (e.id === entry.id ? { ...e, isFavorite: next } : e);
      setResult((prev) => prev ? { ...prev, items: prev.items.map(patch) } : prev);
      setSelected((prev) => prev ? patch(prev) : prev);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu yêu thích.');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setDebounced(query.trim());
    setPage(1);
  };

  const items = onlyFavorites ? (result?.items ?? []).filter((i) => i.isFavorite) : (result?.items ?? []);
  const totalPages = Math.max(1, Math.ceil((result?.total ?? 0) / PAGE_SIZE));

  return (
    <AppShell>
      <header className="mb-6">
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Tra cứu &amp; học từ</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Từ điển Trung – Việt</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Tìm theo chữ Hán, Pinyin (có dấu hoặc không dấu, ví dụ <span lang="zh-Hans">nǐ hǎo</span>, <code>ni3 hao3</code>),
          hoặc nghĩa tiếng Việt. Dữ liệu mẫu gồm 65 từ tự biên và 1.500 mục CVDICT (CC BY-SA 4.0).
        </p>
      </header>

      <form onSubmit={handleSubmit} className="card p-4 sm:p-5" role="search">
        <label htmlFor="dict-query" className="mb-2 block text-sm font-medium">
          Tìm từ vựng
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }}>
              <SearchIcon size={18} />
            </span>
            <input
              id="dict-query"
              className="input pl-10"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nhập 你好, ni3 hao3, hoặc «cảm ơn»…"
              autoComplete="off"
            />
          </div>
          <button type="submit" className="btn-primary sm:w-36" disabled={loading}>
            {loading ? <SpinnerIcon size={16} /> : 'Tìm kiếm'}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label htmlFor="hsk-filter" className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>
            Cấp độ:
          </label>
          <select
            id="hsk-filter"
            className="input w-auto min-h-10 py-1.5 text-sm"
            value={hskLevel ?? ''}
            onChange={(e) => { setHskLevel(e.target.value ? Number(e.target.value) : undefined); setPage(1); }}
          >
            <option value="">Tất cả</option>
            {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>HSK {n}</option>)}
          </select>
          <select
            id="source-filter"
            className="input w-auto min-h-10 py-1.5 text-sm"
            value={source ?? ''}
            onChange={(e) => { setSource(e.target.value ? e.target.value as 'self_authored' | 'cvdict_starter' : undefined); setPage(1); }}
          >
            <option value="">Mọi nguồn</option>
            <option value="self_authored">Bài học tự biên</option>
            <option value="cvdict_starter">CVDICT</option>
          </select>
          <button
            type="button"
            className="btn-secondary min-h-10 px-3 text-sm"
            aria-pressed={onlyFavorites}
            onClick={() => setOnlyFavorites((v) => !v)}
            style={onlyFavorites ? { background: 'var(--color-accent-soft)', color: 'var(--color-accent-strong)' } : undefined}
          >
            <StarIcon size={16} /> Yêu thích
          </button>
        </div>
      </form>

      {history.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--color-text-muted)' }}>
          <span>Tìm gần đây:</span>
          {history.map((h) => (
            <button
              key={h.id}
              type="button"
              className="rounded-full px-2.5 py-1"
              style={{ background: 'var(--color-surface-muted)' }}
              onClick={() => setQuery(h.query)}
            >
              {h.query}
            </button>
          ))}
        </div>
      )}

      {error && <div className="mt-4"><StateNotice tone="error">{error}</StateNotice></div>}

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_300px]">
        <section aria-label="Kết quả tìm kiếm">
          {loading && !result ? (
            <div className="card flex items-center justify-center gap-2 p-8 text-sm" style={{ color: 'var(--color-text-muted)' }}>
              <SpinnerIcon /> Đang tải từ điển…
            </div>
          ) : items.length === 0 ? (
            <div className="card p-8 text-center text-sm" style={{ color: 'var(--color-text-muted)' }}>
              <BookIcon size={24} className="mx-auto mb-2" />
              Không tìm thấy mục phù hợp. Thử Pinyin không dấu hoặc một nghĩa tiếng Việt khác.
            </div>
          ) : (
            <>
              <p className="mb-3 text-xs" style={{ color: 'var(--color-text-muted)' }}>
                {result?.total ?? 0} mục · Trang {page}/{totalPages}
              </p>
              <ul className="space-y-2.5">
                {items.map((entry) => (
                  <li key={entry.id}>
                    <div className="card flex items-start gap-3 p-4">
                      <button
                        type="button"
                        onClick={() => setSelected(entry)}
                        className="min-w-0 flex-1 text-left"
                        aria-label={`Xem chi tiết ${entry.simplified}`}
                      >
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span lang="zh-Hans" className="text-xl font-semibold">{entry.simplified}</span>
                          <span className="text-sm" style={{ color: 'var(--color-accent-strong)' }}>
                            {entry.pinyin}
                          </span>
                          {entry.hskLevel && (
                            <span className="rounded-md px-1.5 py-0.5 text-xs" style={{ background: 'var(--color-surface-muted)' }}>
                              HSK {entry.hskLevel}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm">{entry.vietnameseMeaning}</p>
                        <div className="mt-2"><SourceBadge entry={entry} /></div>
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleFavorite(entry)}
                        aria-label={entry.isFavorite ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}
                        aria-pressed={Boolean(entry.isFavorite)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
                        style={{ color: entry.isFavorite ? 'var(--color-accent-strong)' : 'var(--color-text-muted)' }}
                      >
                        <StarIcon size={19} filled={Boolean(entry.isFavorite)} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              {totalPages > 1 && (
                <nav aria-label="Phân trang" className="mt-5 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Trang trước
                  </button>
                  <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                    {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={page >= totalPages || loading}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Trang sau
                  </button>
                </nav>
              )}
            </>
          )}
        </section>

        <aside aria-label="Chi tiết từ" className="lg:sticky lg:top-6 lg:self-start">
          {selected ? (
            <div className="card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p lang="zh-Hans" className="text-3xl font-semibold">{selected.simplified}</p>
                  {selected.traditional && selected.traditional !== selected.simplified && (
                    <p lang="zh-Hant" className="mt-1 text-sm" style={{ color: 'var(--color-text-muted)' }}>
                      Phồn thể: {selected.traditional}
                    </p>
                  )}
                  <p className="mt-2 text-base font-medium" style={{ color: 'var(--color-accent-strong)' }}>
                    {selected.pinyin}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-secondary min-h-10 px-3 text-sm"
                  onClick={() => setSelected(null)}
                >
                  Đóng
                </button>
              </div>
              <p className="mt-4 text-sm leading-relaxed">{selected.vietnameseMeaning}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs" style={{ color: 'var(--color-text-muted)' }}>
                {selected.partOfSpeech && <span>{selected.partOfSpeech}</span>}
                {selected.hskLevel && <span>· HSK {selected.hskLevel} (mục tiêu 3.0)</span>}
                <SourceBadge entry={selected} />
              </div>
              {selected.exampleChinese && (
                <div className="mt-4 rounded-xl p-3.5" style={{ background: 'var(--color-surface-muted)' }}>
                  <p lang="zh-Hans" className="text-base font-medium">{selected.exampleChinese}</p>
                  <p className="mt-1 text-sm" style={{ color: 'var(--color-accent-strong)' }}>{selected.examplePinyin}</p>
                  <p className="mt-1 text-sm">{selected.exampleVietnamese}</p>
                </div>
              )}
              <p className="mt-4 text-xs leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
                {selected.isOfficial
                  ? 'Nội dung đã xác minh.'
                  : 'Mục chưa xác minh là danh sách HSK chính thức; nghĩa CVDICT có thể còn lỗi máy dịch.'}
              </p>
            </div>
          ) : (
            <div className="card p-5 text-sm" style={{ color: 'var(--color-text-muted)' }}>
              Chọn một từ ở danh sách để xem phiên âm, phồn thể, ví dụ và nguồn dữ liệu.
            </div>
          )}
        </aside>
      </div>
    </AppShell>
  );
}
