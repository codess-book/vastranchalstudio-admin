// Fails when Hindi and English text files don't match: a missing file or key,
// an extra key, or a {{placeholder}} / <tag> that one side lacks.
// Run: npm run i18n:check
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../src/locales/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const [source, ...others] = ['en', 'hi'];
const PLURAL = /_(zero|one|two|few|many|other)$/;

function flatten(obj, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object') flatten(value, path, out);
    else out[path] = String(value);
  }
  return out;
}
const read = (lng, file) => flatten(JSON.parse(readFileSync(join(root, lng, file), 'utf8')));
const tokens = (text) => [...text.matchAll(/\{\{\s*(\w+)[^}]*\}\}|<\/?(\w+)\/?>/g)].map((m) => m[1] ?? `<${m[2]}>`).sort().join(',');
// Plural keys are compared by their base: Hindi and English share the one/other forms.
const base = (key) => key.replace(PLURAL, '');

const problems = [];
for (const file of readdirSync(join(root, source))) {
  const en = read(source, file);
  for (const lng of others) {
    let other;
    try {
      other = read(lng, file);
    } catch (e) {
      problems.push(`${lng}/${file}: ${e.code === 'ENOENT' ? 'missing file' : e.message}`);
      continue;
    }
    const otherBases = new Set(Object.keys(other).map(base));
    const enBases = new Set(Object.keys(en).map(base));
    for (const key of Object.keys(en)) {
      if (!otherBases.has(base(key))) problems.push(`${lng}/${file}: missing "${key}"`);
      else if (key in other && tokens(en[key]) !== tokens(other[key])) {
        problems.push(`${lng}/${file}: "${key}" placeholders differ (${tokens(en[key])} vs ${tokens(other[key])})`);
      }
      if (key in other && !other[key].trim()) problems.push(`${lng}/${file}: "${key}" is empty`);
    }
    for (const key of Object.keys(other)) {
      if (!enBases.has(base(key))) problems.push(`${lng}/${file}: extra "${key}"`);
    }
  }
}
for (const lng of others) {
  for (const file of readdirSync(join(root, lng))) {
    if (!readdirSync(join(root, source)).includes(file)) problems.push(`${lng}/${file}: no English file`);
  }
}

// Every error code the code can throw (fail(…, 'SOME_CODE'), 'SOME_CODE' constants)
// must have words in errors.json. Codes are UPPER_SNAKE with at least one _.
const src = new URL('../src/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const errorWords = new Set(Object.keys(read(source, 'errors.json')).map(base));
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.jsx?$/.test(name)) {
      for (const [, code] of readFileSync(path, 'utf8').matchAll(/'([A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+)'/g)) {
        if (!errorWords.has(code)) problems.push(`${path.slice(src.length)}: error code ${code} has no words in errors.json`);
      }
    }
  }
}
walk(join(src, 'features'));
// Pages and components can throw codes too.
walk(join(src, 'pages'));
walk(join(src, 'components'));

if (problems.length) {
  console.error(`Locale check failed (${problems.length}):\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log('Locale check passed.');
