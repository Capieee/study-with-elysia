interface StateNoticeProps {
  tone: 'error' | 'info' | 'success';
  children: React.ReactNode;
}

export function StateNotice({ tone, children }: StateNoticeProps) {
  return (
    <div className={`notice notice-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}
