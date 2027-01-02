import { objectSchema, optionalInt, optionalString, requiredString, type Schema } from './schemas';

export interface VocabularyEntry {
  id: string;
  simplified: string;
  traditional: string | null;
  pinyin: string;
  vietnameseMeaning: string;
  partOfSpeech: string | null;
  hskLevel: number | null;
  syllabusVersion: string;
  topic: string | null;
  exampleChinese: string | null;
  examplePinyin: string | null;
  exampleVietnamese: string | null;
  source: 'official_hsk3_syllabus' | 'cvdict_starter';
  isOfficial: boolean;
  isFavorite?: boolean;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface CourseLevelSummary {
  id: string;
  levelNumber: number;
  titleVi: string;
  syllabusVersion: string;
  unitCount: number;
  lessonCount: number;
}

export interface CourseDetail {
  id: string;
  slug: string;
  titleVi: string;
  descriptionVi: string;
  syllabusVersion: string;
  levels: CourseLevelSummary[];
}

export interface DictionaryQuery {
  q: string;
  page: number;
  limit: number;
  hskLevel?: number;
  source?: 'official_hsk3_syllabus' | 'cvdict_starter';
}

export const dictionaryQuerySchema: Schema<DictionaryQuery> = objectSchema<DictionaryQuery>({
  q: (value, path, issues) => {
    if (value === undefined || value === null) return '';
    if (typeof value !== 'string' || value.length > 80) {
      issues.push({ path, message: 'Expected a string of up to 80 characters.' });
      return '';
    }
    return value.trim();
  },
  page: (value, path, issues) => {
    if (value === undefined) return 1;
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > 10000) {
      issues.push({ path, message: 'Expected a positive page number.' });
      return 1;
    }
    return n;
  },
  limit: (value, path, issues) => {
    if (value === undefined) return 20;
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > 50) {
      issues.push({ path, message: 'Expected a limit between 1 and 50.' });
      return 20;
    }
    return n;
  },
  hskLevel: (value, path, issues) => {
    if (value === undefined || value === '') return undefined;
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > 9) {
      issues.push({ path, message: 'Expected an HSK level between 1 and 9.' });
      return undefined;
    }
    return n;
  },
  // Public opaque codes; internal source values never leave the backend.
  source: (value, path, issues) => {
    if (value === undefined || value === '') return undefined;
    if (value === 'hsk') return 'official_hsk3_syllabus';
    if (value === 'cvdict') return 'cvdict_starter';
    issues.push({ path, message: 'Expected hsk or cvdict.' });
    return undefined;
  },
});

export const createVocabularySchema: Schema<{
  simplified: string;
  traditional?: string;
  pinyin: string;
  vietnameseMeaning: string;
  partOfSpeech?: string;
  hskLevel?: number;
  topic?: string;
  exampleChinese?: string;
  examplePinyin?: string;
  exampleVietnamese?: string;
}> = objectSchema({
  simplified: requiredString(1, 40),
  traditional: optionalString(false, 0, 40),
  pinyin: requiredString(1, 80),
  vietnameseMeaning: requiredString(1, 240),
  partOfSpeech: optionalString(false, 0, 40),
  hskLevel: optionalInt(1, 9),
  topic: optionalString(false, 0, 80),
  exampleChinese: optionalString(false, 0, 200),
  examplePinyin: optionalString(false, 0, 200),
  exampleVietnamese: optionalString(false, 0, 240),
});
