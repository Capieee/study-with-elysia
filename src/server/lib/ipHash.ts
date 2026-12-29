/** Stores a salted digest instead of a raw client IP in audit events. */
export async function hashIp(ip: string | undefined, salt: string): Promise<string | null> {
  if (!ip) return null;
  const bytes = new TextEncoder().encode(`${salt}:${ip}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
