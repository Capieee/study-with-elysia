const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value: string): string | null {
  const email = value.trim();
  if (!email) return 'Vui lòng nhập email.';
  if (!EMAIL_PATTERN.test(email)) return 'Email không đúng định dạng.';
  return null;
}

export function validatePassword(value: string, label = 'Mật khẩu'): string | null {
  if (!value) return `Vui lòng nhập ${label.toLowerCase()}.`;
  if (value.length < 6) return `${label} phải có tối thiểu 6 ký tự.`;
  return null;
}

export function validateDisplayName(value: string): string | null {
  const name = value.trim();
  if (name.length > 80) return 'Tên hiển thị không được quá 80 ký tự.';
  return null;
}
