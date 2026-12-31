import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync('migrations/0009_official_hsk3_complete.sql', 'utf8');
const body = src.split('\n')
  .filter((l) => l.startsWith('INSERT OR IGNORE INTO vocabulary'))
  .map((l) => l.replace("'official-hsk3-v-", "'official-hsk3-final-v-"))
  .join('\n');

const header = '-- Migration 0011: Complete official HSK 3.0 vocabulary (CLEC 2025-11) after ID collision fix';
writeFileSync('migrations/0011_official_hsk3_full.sql', `${header}\n${body}\n`, 'utf8');
console.log(`Generated 0011 with ${body.split('\n').length} official vocabulary rows.`);
