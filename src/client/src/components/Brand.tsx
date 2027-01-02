import type { CSSProperties } from 'react';

interface BrandProps {
  compact?: boolean;
}

export function Brand({ compact = false }: BrandProps) {
  return (
    <div className="flex items-center gap-3">
      <img
        src="/elysia_icon.jpg"
        alt=""
        aria-hidden="true"
        width={40}
        height={40}
        className="h-10 w-10 shrink-0 rounded-xl object-cover ring-2"
        style={{ '--tw-ring-color': 'var(--color-accent-soft)' } as CSSProperties}
      />
      <div className="leading-tight">
        <p className="text-base font-semibold tracking-tight">Study with Elysia</p>
        {!compact && (
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            Học tiếng Trung một cách bền bỉ
          </p>
        )}
      </div>
    </div>
  );
}
