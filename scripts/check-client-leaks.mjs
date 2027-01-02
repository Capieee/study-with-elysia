/** Fails the build if backend internals or secrets leak into client assets. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'dist-client';
const FORBIDDEN = [
  'SELECT ', 'INSERT INTO', 'UPDATE ', 'DELETE FROM', 'CREATE TABLE',
  'official_hsk3_syllabus', 'cvdict_starter', 'd1_databases',
  'database_id', '.dev.vars', 'wrangler.jsonc', 'FIREBASE_WEB_API_KEY',
  'FIREBASE_PROJECT_ID', 'AIza', 'CLOUDFLARE_API_TOKEN',
];

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

const hits = [];
for (const path of files(DIR)) {
  if (!/\.(js|css|html|svg|json)$/i.test(path)) continue;
  const content = readFileSync(path, 'utf8');
  for (const token of FORBIDDEN) {
    if (content.includes(token)) hits.push(`${path}: ${token}`);
  }
}

if (hits.length) {
  console.error('Client bundle contains forbidden backend internals:\n' + hits.join('\n'));
  process.exit(1);
}
console.log(`Client bundle clean: no SQL, secrets or backend identifiers in ${files(DIR).length} assets.`);
