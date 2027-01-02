import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { AppShell } from '../components/AppShell';
import { StateNotice } from '../components/StateNotice';
import { BookIcon, SpinnerIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/apiClient';

interface Cue { start: number; end: number; text: string }
interface Note { id: string; startSec: number; sentence: string; note: string; createdAt: string }
interface VideoDetail {
  id: string;
  youtubeId: string;
  title: string;
  subtitle: { provenance: string; format: string; cueCount: number; cues: Cue[] } | null;
  notes: Note[];
}
interface VideoSummary { id: string; youtube_id: string; title: string; note_count: number; provenance: string | null; cue_count: number | null }

function extractYoutubeId(input: string): string | null {
  const trimmed = input.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?[^#]*v=)([A-Za-z0-9_-]{11})/,
    /(?:youtu\.be\/)([A-Za-z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/,
    /^([A-Za-z0-9_-]{11})$/,
  ];
  for (const p of patterns) { const m = p.exec(trimmed); if (m) return m[1]; }
  return null;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function VideoPage() {
  const { getToken } = useAuth();
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [videos, setVideos] = useState<VideoSummary[]>([]);
  const [current, setCurrent] = useState<VideoDetail | null>(null);
  const [currentSec, setCurrentSec] = useState(0);
  const [noteText, setNoteText] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const playingRef = useRef(false);

  const loadList = useCallback(async () => {
    try {
      const token = await getToken();
      const res = await apiRequest<{ items: VideoSummary[] }>('/video', { token });
      setVideos(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách video.');
    }
  }, [getToken]);

  const openVideo = useCallback(async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      const token = await getToken();
      const detail = await apiRequest<VideoDetail>(`/video/${encodeURIComponent(id)}`, { token });
      setCurrent(detail);
      setCurrentSec(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải video.');
    } finally {
      setBusy(false);
    }
  }, [getToken]);

  useEffect(() => { void loadList().finally(() => setBusy(false)); }, [loadList]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== 'https://www.youtube-nocookie.com') return;
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (typeof data?.info?.currentTime === 'number') setCurrentSec(data.info.currentTime);
        if (data?.event === 'infoDelivery' && typeof data?.info?.playerState === 'number') {
          playingRef.current = data.info.playerState === 1;
        }
      } catch { /* ignore unrelated messages */ }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    if (!current) return;
    const timer = setInterval(() => {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func: 'getCurrentTime', args: [] }),
        'https://www.youtube-nocookie.com',
      );
    }, 500);
    return () => clearInterval(timer);
  }, [current]);

  const seekTo = (sec: number) => {
    setCurrentSec(sec);
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: 'command', func: 'seekTo', args: [sec, true] }),
      'https://www.youtube-nocookie.com',
    );
  };

  const addVideo = async (e: FormEvent) => {
    e.preventDefault();
    const youtubeId = extractYoutubeId(url);
    if (!youtubeId) { setError('Link YouTube không hợp lệ.'); return; }
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const token = await getToken();
      const created = await apiRequest<{ id: string }>('/video', {
        method: 'POST', token, body: { youtubeId, title: title.trim() || undefined },
      });
      setUrl(''); setTitle('');
      await loadList();
      await openVideo(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thêm video.');
    } finally {
      setBusy(false);
    }
  };

  const uploadSubtitles = async (file: File) => {
    if (!current) return;
    if (file.size > 200_000) { setError('Tệp phụ đề tối đa 200 KB.'); return; }
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const content = await file.text();
      const token = await getToken();
      const res = await apiRequest<{ cueCount: number; format: string }>(
        `/video/${encodeURIComponent(current.id)}/subtitles`,
        { method: 'POST', token, body: { content } },
      );
      setNotice(`Đã tải ${res.cueCount} câu phụ đề (${res.format.toUpperCase()}) do bạn cung cấp.`);
      await openVideo(current.id);
      await loadList();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Phụ đề không hợp lệ.');
    } finally {
      setBusy(false);
    }
  };

  const activeIndex = current?.subtitle
    ? current.subtitle.cues.findIndex((c) => currentSec >= c.start && currentSec <= c.end)
    : -1;
  const activeCue = activeIndex >= 0 && current?.subtitle ? current.subtitle.cues[activeIndex] : null;

  const saveNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!current || !activeCue || !noteText.trim()) return;
    try {
      const token = await getToken();
      await apiRequest(`/video/${encodeURIComponent(current.id)}/notes`, {
        method: 'POST', token,
        body: { startSec: activeCue.start, sentence: activeCue.text, note: noteText.trim() },
      });
      setNoteText('');
      await openVideo(current.id);
      await loadList();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu ghi chú.');
    }
  };

  const deleteNote = async (noteId: string) => {
    try {
      const token = await getToken();
      await apiRequest(`/video/notes/${encodeURIComponent(noteId)}`, { method: 'DELETE', token });
      if (current) await openVideo(current.id);
      await loadList();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xoá ghi chú.');
    }
  };

  return (
    <AppShell>
      <header className="mb-6">
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Học qua video</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">YouTube Learning Studio</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Nhúng video YouTube bằng trình phát chính thức. Phụ đề chỉ lấy từ tệp VTT/SRT bạn tự cung cấp —
          ứng dụng không tải phụ đề của video bên thứ ba và không lưu trữ lại video.
        </p>
      </header>

      <section className="card p-5">
        <h2 className="text-base font-semibold">Thêm video để học</h2>
        <form onSubmit={addVideo} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input className="input flex-1" type="url" value={url} onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=…" aria-label="Link YouTube" required />
          <input className="input sm:w-52" value={title} onChange={(e) => setTitle(e.target.value)}
            placeholder="Tên gọi (tuỳ chọn)" aria-label="Tên video" maxLength={120} />
          <button type="submit" className="btn-primary sm:w-36" disabled={busy}>Thêm video</button>
        </form>
      </section>

      {error && <div className="mt-4"><StateNotice tone="error">{error}</StateNotice></div>}
      {notice && <div className="mt-4"><StateNotice tone="success">{notice}</StateNotice></div>}

      {videos.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {videos.map((v) => (
            <button key={v.id} type="button" className="btn-secondary text-sm"
              style={current?.id === v.id ? { borderColor: 'var(--color-accent-strong)', color: 'var(--color-accent-strong)' } : undefined}
              onClick={() => void openVideo(v.id)}>
              {v.title || v.youtube_id} <span style={{ color: 'var(--color-text-muted)' }}>({v.note_count} ghi chú)</span>
            </button>
          ))}
        </div>
      )}

      {busy && !current && <div className="card mt-5 flex items-center justify-center gap-2 p-8 text-sm" style={{ color: 'var(--color-text-muted)' }}><SpinnerIcon /> Đang tải…</div>}

      {current && (
        <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_320px]">
          <div>
            <div className="card overflow-hidden">
              <iframe
                ref={iframeRef}
                title={current.title || 'Trình phát YouTube'}
                width="100%"
                className="aspect-video w-full border-0"
                src={`https://www.youtube-nocookie.com/embed/${current.youtubeId}?enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <div className="card mt-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">{current.title || current.youtubeId}</p>
                  <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                    Thời điểm hiện tại: {formatTime(currentSec)}
                  </p>
                </div>
                <label className="btn-secondary cursor-pointer text-sm">
                  Tải phụ đề VTT/SRT
                  <input type="file" accept=".vtt,.srt,text/vtt" className="sr-only"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadSubtitles(f); e.target.value = ''; }} />
                </label>
              </div>
              {!current.subtitle ? (
                <div className="mt-4"><StateNotice tone="info">Chưa có phụ đề. Hãy tải tệp .vtt hoặc .srt của bạn để bật đồng bộ theo câu và nhấn để tua.</StateNotice></div>
              ) : (
                <p className="mt-3 text-xs font-medium" style={{ color: 'var(--color-accent-strong)' }}>
                  Nguồn phụ đề: {current.subtitle.provenance === 'user_provided' ? 'Người dùng cung cấp' : current.subtitle.provenance} · {current.subtitle.cueCount} câu
                </p>
              )}
            </div>
          </div>

          <aside className="space-y-4">
            {current.subtitle && (
              <section className="card p-4" aria-label="Phụ đề theo câu">
                <h2 className="text-sm font-semibold">Phụ đề · nhấn để tua</h2>
                <ul className="mt-3 max-h-80 space-y-1 overflow-y-auto">
                  {current.subtitle.cues.map((cue, i) => (
                    <li key={`${cue.start}-${i}`}>
                      <button type="button" onClick={() => seekTo(cue.start)}
                        className="w-full rounded-lg px-3 py-2 text-left text-sm transition-colors"
                        style={i === activeIndex ? { background: 'var(--color-accent-soft)', color: 'var(--color-accent-strong)' } : undefined}>
                        <span className="mr-2 text-xs" style={{ color: 'var(--color-text-muted)' }}>{formatTime(cue.start)}</span>
                        <span lang="zh-Hans">{cue.text}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {activeCue && (
              <form onSubmit={saveNote} className="card p-4">
                <h2 className="text-sm font-semibold">Ghi chú câu đang xem</h2>
                <p lang="zh-Hans" className="mt-1 text-xs" style={{ color: 'var(--color-text-muted)' }}>{activeCue.text}</p>
                <textarea className="input mt-3 min-h-20" value={noteText} onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Ghi chú của bạn…" maxLength={1000} required />
                <button type="submit" className="btn-primary mt-3">Lưu ghi chú</button>
              </form>
            )}

            <section className="card p-4" aria-label="Ghi chú đã lưu">
              <h2 className="flex items-center gap-2 text-sm font-semibold"><BookIcon size={16} /> Ghi chú ({current.notes.length})</h2>
              {current.notes.length === 0 ? (
                <p className="mt-2 text-xs" style={{ color: 'var(--color-text-muted)' }}>Chưa có ghi chú nào.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {current.notes.map((n) => (
                    <li key={n.id} className="rounded-lg p-3" style={{ background: 'var(--color-surface-muted)' }}>
                      <div className="flex items-start justify-between gap-2">
                        <button type="button" className="text-left text-xs font-medium" style={{ color: 'var(--color-accent-strong)' }}
                          onClick={() => seekTo(n.startSec)}>{formatTime(n.startSec)} · <span lang="zh-Hans">{n.sentence}</span></button>
                        <button type="button" className="text-xs" style={{ color: 'var(--color-text-muted)' }}
                          aria-label="Xoá ghi chú" onClick={() => void deleteNote(n.id)}>Xoá</button>
                      </div>
                      <p className="mt-1 text-sm">{n.note}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      )}
    </AppShell>
  );
}
