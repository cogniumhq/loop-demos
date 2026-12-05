// check.mjs — the demo-06 check: a small, committed lint for the one pattern the
// requirement names (Moodle DML placeholders). Demo-grade on purpose: PHP has no
// Cognium Engine analyser, so this shows the loop accepting any check as evidence.
// Usage: node check.mjs <file.php> [--out record.json]
// Exit: 0 every DML call uses placeholders, 1 a call concatenates, 2 usage error.
import { readFileSync, writeFileSync } from 'node:fs';

const arg = (k) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : undefined; };
const file = process.argv[2];
if (!file || file.startsWith('-')) { console.error('usage: node check.mjs <file.php> [--out record.json]'); process.exit(2); }
const src = readFileSync(file, 'utf8');

const calls = [...src.matchAll(/\$DB->get_records?_sql\s*\(([\s\S]*?)\);\s*$/gm)];
// Fallback: also match mid-expression calls.
if (!calls.length) for (const m of src.matchAll(/\$DB->get_records?_sql\s*\(([\s\S]*?)\)/g)) calls.push(m);

const verdicts = calls.map((m, i) => {
  const args = m[1];
  const line = src.slice(0, m.index).split('\n').length;
  const concatenates = /(["'])\s*\.\s*\$/.test(args);
  const placeholder = args.includes('?') && /,\s*\[/.test(args);
  const verdict = concatenates ? 'fail' : (placeholder ? 'pass' : 'unknown');
  return { rule: 'sql-placeholders', call: i + 1, line, verdict };
});

const record = {
  tool: 'loop-php-lint@1',
  file,
  verdicts,
  summary: {
    fail: verdicts.filter((v) => v.verdict === 'fail').length,
    pass: verdicts.filter((v) => v.verdict === 'pass').length,
    unknown: verdicts.filter((v) => v.verdict === 'unknown').length,
  },
};
const out = arg('--out');
if (out) writeFileSync(out, JSON.stringify(record, null, 1) + '\n');
console.log(`${file}: ${record.summary.fail} fail, ${record.summary.pass} pass, ${record.summary.unknown} unknown`);
process.exit(record.summary.fail > 0 ? 1 : 0);
