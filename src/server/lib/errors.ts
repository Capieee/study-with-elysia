import { ZodError } from 'zod';
import type { ApiFailure, ApiSuccess } from '../../shared/contracts';

export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function success<T>(data: T): ApiSuccess<T> {
  return { data };
}

export function failure(code: string, message: string, details?: unknown): ApiFailure {
  return { error: { code, message, ...(details === undefined ? {} : { details }) } };
}

export function toErrorResponse(err: unknown): Response {
  if (err instanceof AppError) {
    return Response.json(
      failure(err.code, err.message, err.details),
      { status: err.status },
    );
  }
  if (err instanceof ZodError) {
    return Response.json(
      failure('VALIDATION_ERROR', 'Dữ liệu không hợp lệ.', err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }))),
      { status: 400 },
    );
  }
  // Never expose internal error details, SQL, stack traces or secrets.
  console.error('Unhandled API error:', err instanceof Error ? err.name : 'unknown');
  return Response.json(
    failure('INTERNAL_ERROR', 'Đã xảy ra lỗi. Vui lòng thử lại sau.'),
    { status: 500 },
  );
}
