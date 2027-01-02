import { useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Brand } from './Brand';
import { BookIcon, HomeIcon, LogoutIcon, SearchIcon, SparkleIcon, TargetIcon, UserIcon } from './Icons';
import { ElysiaAssistant } from './ElysiaAssistant';

const NAV_ITEMS = [
  { to: '/', label: 'Tổng quan', end: true, Icon: HomeIcon },
  { to: '/courses', label: 'Khoá học', end: false, Icon: BookIcon },
  { to: '/dictionary', label: 'Từ điển', end: false, Icon: SearchIcon },
  { to: '/grammar', label: 'Ngữ pháp', end: false, Icon: TargetIcon },
  { to: '/flashcards', label: 'Thẻ ghi nhớ', end: false, Icon: SparkleIcon },
  { to: '/practice', label: 'Luyện tập', end: false, Icon: TargetIcon },
  { to: '/video', label: 'Video', end: false, Icon: BookIcon },
  { to: '/account', label: 'Tài khoản', end: false, Icon: UserIcon },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="min-h-screen lg:flex">
      <aside
        className="border-b px-4 py-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r lg:px-5 lg:py-6"
        style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
      >
        <div className="flex items-center justify-between gap-3 lg:justify-start">
          <Brand compact />
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="btn-secondary lg:hidden"
          >
            {signingOut ? 'Đang thoát…' : <><LogoutIcon size={17} /> Thoát</>}
          </button>
        </div>

        <nav aria-label="Điều hướng chính" className="mt-3 flex flex-wrap gap-2 lg:mt-8 lg:flex-col">
          {NAV_ITEMS.map(({ Icon, ...item }) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className="flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors"
              style={({ isActive }) => ({
                background: isActive ? 'var(--color-accent-soft)' : 'transparent',
                color: isActive ? 'var(--color-accent-strong)' : 'var(--color-text)',
              })}
            >
              <Icon size={19} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto hidden border-t pt-4 lg:block" style={{ borderColor: 'var(--color-border)' }}>
          <div className="mb-3 flex min-w-0 items-center gap-2.5">
            <img src="/elysia_icon.jpg" alt="" aria-hidden="true" width={32} height={32} className="h-8 w-8 shrink-0 rounded-full object-cover" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{session?.user.displayName ?? 'Học viên'}</p>
              <p className="truncate text-xs" style={{ color: 'var(--color-text-muted)' }}>
                {session?.user.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="btn-secondary w-full"
          >
            {signingOut ? 'Đang thoát…' : <><LogoutIcon size={17} /> Đăng xuất</>}
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-8 sm:py-10">
          {children}
        </main>
      </div>
      <ElysiaAssistant />
    </div>
  );
}
