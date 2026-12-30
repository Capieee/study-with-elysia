/** Removes tone marks and normalizes ü for indexed toneless Pinyin search. */
export function normalizePinyin(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[uü]/g, 'u')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Expands numbered Pinyin (`ni3 hao3`) and toneless Pinyin (`ni hao`)
 * into the normalized plain form stored in `vocabulary.pinyin_plain`.
 */
export function normalizePinyinQuery(input: string): string {
  const cleaned = input.replace(/[uü]/g, 'u').toLowerCase();
  const withoutNumbers = cleaned.replace(/[1-5]/g, '');
  const toneless = normalizePinyin(withoutNumbers);
  const numbered = normalizePinyin(cleaned.replace(/[1-5]/g, ' '));
  return toneless || numbered;
}
