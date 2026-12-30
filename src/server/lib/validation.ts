import type { Context } from 'hono';
import type { Schema } from '../../shared/schemas';
import { AppError } from './errors';

export async function parseBody<T>(
  c: Context,
  schema: Schema<T>,
  allowEmpty = false,
): Promise<T> {
  const text = await c.req.text();
  if (!text.trim()) {
    if (allowEmpty) return schema.parse({});
    throw new AppError(400, 'VALIDATION_ERROR', 'Nội dung yêu cầu không được để trống.');
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new AppError(400, 'VALIDATION_ERROR', 'Nội dung yêu cầu không phải JSON hợp lệ.');
  }
  return schema.parse(raw);
}
