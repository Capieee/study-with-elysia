export interface ValidationIssue {
  path: string;
  message: string;
}

export class SchemaValidationError extends Error {
  constructor(public readonly issues: ValidationIssue[]) {
    super('Validation failed.');
    this.name = 'SchemaValidationError';
  }
}

export interface Schema<T> {
  parse(input: unknown): T;
}

export function objectSchema<T extends object>(
  fields: { [K in keyof T]: (value: unknown, path: string, issues: ValidationIssue[]) => T[K] },
  options: { allowUnknown?: boolean; refine?: (value: T, issues: ValidationIssue[]) => void } = { allowUnknown: true },
): Schema<T> {
  return {
    parse(input: unknown): T {
      if (typeof input !== 'object' || input === null || Array.isArray(input)) {
        throw new SchemaValidationError([{ path: '', message: 'Expected an object.' }]);
      }
      const raw = input as Record<string, unknown>;
      const issues: ValidationIssue[] = [];
      if (!options.allowUnknown) {
        for (const key of Object.keys(raw)) {
          if (!(key in fields)) issues.push({ path: key, message: 'Unrecognized key.' });
        }
      }
      const result = {} as T;
      for (const key of Object.keys(fields) as Array<keyof T>) {
        result[key] = fields[key](raw[key as string], key as string, issues);
      }
      options.refine?.(result, issues);
      if (issues.length) throw new SchemaValidationError(issues);
      return result;
    },
  };
}

export function optionalString(trim: boolean, min: number, max: number) {
  return (value: unknown, path: string, issues: ValidationIssue[]): string | undefined => {
    if (value === undefined) return undefined;
    if (typeof value !== 'string') {
      issues.push({ path, message: 'Expected a string.' });
      return undefined;
    }
    const normalized = trim ? value.trim() : value;
    if (normalized.length < min || normalized.length > max) {
      issues.push({ path, message: `Must be between ${min} and ${max} characters.` });
    }
    return normalized;
  };
}

export function requiredString(min: number, max: number) {
  return (value: unknown, path: string, issues: ValidationIssue[]): string => {
    if (typeof value !== 'string' || value.length < min || value.length > max) {
      issues.push({ path, message: `Expected a string of ${min}–${max} characters.` });
      return '';
    }
    return value;
  };
}

export function optionalInt(min: number, max: number) {
  return (value: unknown, path: string, issues: ValidationIssue[]): number | undefined => {
    if (value === undefined) return undefined;
    if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
      issues.push({ path, message: `Expected an integer between ${min} and ${max}.` });
      return undefined;
    }
    return value;
  };
}

export function optionalLiteral<T extends string>(allowed: readonly T[]) {
  return (value: unknown, path: string, issues: ValidationIssue[]): T | undefined => {
    if (value === undefined) return undefined;
    if (typeof value !== 'string' || !allowed.includes(value as T)) {
      issues.push({ path, message: `Expected one of: ${allowed.join(', ')}.` });
      return undefined;
    }
    return value as T;
  };
}
