import type { Context } from 'hono';
import type { z } from 'zod';
import { AppError } from './errors';

export async function parseBody<T extends z.ZodTypeAny>(
  c: Context,
  schema: T,
  allowEmpty = false,
): Promise<z.infer<T>> {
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
