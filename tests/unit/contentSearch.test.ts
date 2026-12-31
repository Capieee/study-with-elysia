import { describe, expect, it } from 'vitest';
import { normalizePinyin, normalizePinyinQuery } from '../../src/server/lib/pinyin';
import { buildSearchClause } from '../../src/server/db/contentRepository';
import { dictionaryQuerySchema } from '../../src/shared/content';

describe('Pinyin normalization', () => {
  it('removes tone marks and normalizes ü', () => {
    expect(normalizePinyin('nǐ hǎo')).toBe('ni hao');
    expect(normalizePinyin('lǜ')).toBe('lu');
    expect(normalizePinyin('Zhōngwén')).toBe('zhongwen');
  });

  it('handles numbered and toneless pinyin queries', () => {
    expect(normalizePinyinQuery('ni3 hao3')).toBe('nihao');
    expect(normalizePinyinQuery('ni hao')).toBe('nihao');
    expect(normalizePinyinQuery('zhong1 guo2')).toBe('zhongguo');
  });
});

describe('buildSearchClause', () => {
  it('uses Han prefix search on simplified and traditional columns', () => {
    const query = dictionaryQuerySchema.parse({ q: '你好' });
    const { where, params } = buildSearchClause(query);
    expect(where).toContain('v.simplified LIKE');
    expect(where).toContain('v.traditional LIKE');
    expect(params).toEqual(['你好%', '你好%']);
  });

  it('uses indexed pinyin_plain prefix and Vietnamese substring search for Latin queries', () => {
    const query = dictionaryQuerySchema.parse({ q: 'ni3 hao3' });
    const { where, params } = buildSearchClause(query);
    expect(where).toContain('v.pinyin_plain LIKE');
    expect(where).toContain('v.vietnamese_meaning LIKE');
    expect(params[0]).toBe('nihao%');
  });

  it('escapes LIKE wildcards', () => {
    const query = dictionaryQuerySchema.parse({ q: '100%' });
    const { params } = buildSearchClause(query);
    expect(params.some((p) => typeof p === 'string' && p.includes('100\\%'))).toBe(true);
  });

  it('applies HSK level and source filters', () => {
    const query = dictionaryQuerySchema.parse({ hskLevel: '1', source: 'official_hsk3_syllabus' });
    const { where, params } = buildSearchClause(query);
    expect(where).toContain('v.hsk_level = ?');
    expect(where).toContain('v.source = ?');
    expect(params).toEqual([1, 'official_hsk3_syllabus']);
  });
});
