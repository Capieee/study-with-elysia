import type { ReactNode } from 'react';
import { Brand } from './Brand';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-6">
      <div className="w-full max-w-[440px]">
        <div className="mb-8 flex justify-center">
          <Brand />
        </div>
        <section className="card p-6 sm:p-8" style={{ boxShadow: '0 8px 30px rgba(43, 39, 38, 0.04)' }}>
          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-1.5 text-sm" style={{ color: 'var(--color-text-muted)' }}>
              {subtitle}
            </p>
          </div>
          {children}
        </section>
        <p className="mt-6 text-center text-xs" style={{ color: 'var(--color-text-muted)' }}>
          Study with Elysia · Học tiếng Trung theo lộ trình, ôn tập đều đặn
        </p>
      </div>
    </main>
  );
}
