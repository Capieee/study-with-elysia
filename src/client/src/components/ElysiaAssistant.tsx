import { useState } from 'react';
import { Link } from 'react-router-dom';
import { StateNotice } from './StateNotice';
import { CloseIcon } from './Icons';

/**
 * Compact Elysia launcher with her avatar. No simulated chat replies:
 * clearly states the assistant is unavailable until an approved provider exists (§3.12).
 */
export function ElysiaAssistant() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {open && (
        <section
          aria-label="Trợ lý Elysia"
          className="card w-[min(320px,calc(100vw-40px))] p-4"
          style={{ boxShadow: '0 12px 32px rgba(43, 39, 38, 0.10)' }}
        >
          <div className="flex items-center gap-3">
            <img src="/elysia_icon.jpg" alt="Elysia" width={44} height={44} className="h-11 w-11 rounded-xl object-cover" />
            <div>
              <p className="text-sm font-semibold">Elysia</p>
              <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Trợ lý học tập</p>
            </div>
            <button
              type="button"
              className="ml-auto flex h-11 w-11 items-center justify-center rounded-lg text-sm"
              style={{ color: 'var(--color-text-muted)' }}
              aria-label="Đóng trợ lý Elysia"
              onClick={() => setOpen(false)}
            >
              <CloseIcon size={18} />
            </button>
          </div>
          <div className="mt-3">
            <StateNotice tone="info">
              Elysia chưa khả dụng vì chưa có nhà cung cấp được phê duyệt. Mình không tạo câu trả lời giả;
              bạn vẫn học đầy đủ với nội dung HSK 3.0 chính thức.
            </StateNotice>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/dictionary" className="btn-secondary text-sm" onClick={() => setOpen(false)}>Từ điển</Link>
            <Link to="/flashcards" className="btn-secondary text-sm" onClick={() => setOpen(false)}>Thẻ ghi nhớ</Link>
          </div>
        </section>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? 'Đóng trợ lý Elysia' : 'Mở trợ lý Elysia'}
        className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white p-1 transition-transform hover:scale-105"
        style={{ border: '1px solid var(--color-border)', boxShadow: '0 8px 24px rgba(43, 39, 38, 0.10)' }}
      >
        <img src="/elysia_icon.jpg" alt="" aria-hidden="true" width={46} height={46} className="h-full w-full rounded-xl object-cover" />
      </button>
    </div>
  );
}
