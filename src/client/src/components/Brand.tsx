interface BrandProps {
  compact?: boolean;
}

export function Brand({ compact = false }: BrandProps) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg font-semibold text-white"
        style={{ background: 'var(--color-accent-strong)' }}
      >
        E
      </span>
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
