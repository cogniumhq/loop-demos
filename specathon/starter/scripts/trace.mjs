// trace.mjs — spec-to-test traceability for a Specifica project.
// Usage: node trace.mjs <project-dir> [node-test-tap-output-file] [--json out.json]
// 1. Runs @specifica/format validate() on every item folder.
// 2. Reads <!--block:req|edge {"id":...}--> markers from spec.md.
// 3. Reads TAP output from `node --test --test-reporter=tap` and matches tests whose
//    name starts with an id (e.g. "req-003 ..." or "edge-001 ...").
// Prints a table and an overall trace score: ids with >=1 passing test and no failing test.
import { readFileSync, readdirSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { validate } from '@specifica/format';

const args = process.argv.slice(2);
const jsonIdx = args.indexOf('--json');
const jsonOut = jsonIdx >= 0 ? args[jsonIdx + 1] : null;
const [projectDir, tapFile] = args.filter((a, i) => a !== '--json' && !(jsonIdx >= 0 && i === jsonIdx + 1));
const root = resolve(projectDir ?? '.');
const specRoot = join(root, '.specifica');
if (!existsSync(specRoot)) { console.error('no .specifica/ folder in ' + root); process.exit(2); }

const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : undefined);
const items = readdirSync(specRoot).filter((d) => statSync(join(specRoot, d)).isDirectory());

const validation = [];
const checks = [];
for (const item of items) {
  const dir = join(specRoot, item);
  const files = { __slug: item };
  for (const f of ['spec.md', 'design.md', 'tasks.md']) { const c = read(join(dir, f)); if (c !== undefined) files[f] = c; }
  const v = validate(files);
  validation.push({ item, ...v });
  const spec = files['spec.md'] ?? '';
  const re = /<!--block:(req|edge)\s+(\{.*?\})-->\s*\n([^\n]*)/g;
  let m;
  while ((m = re.exec(spec))) {
    let meta = {};
    try { meta = JSON.parse(m[2]); } catch { meta = { id: '(bad json)' }; }
    const text = m[3].replace(/^-\s*(\[[ x]\]\s*)?/, '').trim();
    const ticked = /^-\s*\[x\]/i.test(m[3]);
    checks.push({ item, kind: m[1], id: meta.id, status: meta.status ?? null, ticked, text });
  }
}

// Parse TAP: lines like "ok 3 - req-003 something" / "not ok 4 - edge-001 ..." at any indent.
const tests = [];
if (tapFile && existsSync(tapFile)) {
  for (const line of readFileSync(tapFile, 'utf8').split('\n')) {
    const t = line.match(/^\s*(not ok|ok)\s+\d+\s+-\s+(.*?)(\s+#\s*(SKIP|TODO).*)?$/);
    if (!t) continue;
    const idm = t[2].match(/^((?:req|edge)-\d{3})\b/);
    if (!idm) continue;
    tests.push({ id: idm[1], name: t[2], pass: t[1] === 'ok' && !t[3] });
  }
}

const rows = checks.map((c) => {
  const mine = tests.filter((t) => t.id === c.id);
  const passing = mine.filter((t) => t.pass).length;
  const failing = mine.length - passing;
  const traced = passing > 0 && failing === 0;
  return { ...c, tests: mine.length, passing, failing, traced };
});
const orphanTests = tests.filter((t) => !checks.some((c) => c.id === t.id));
const traced = rows.filter((r) => r.traced).length;
const score = rows.length ? Math.round((100 * traced) / rows.length) : 0;
const statusDrift = rows.filter((r) => r.kind === 'req' && ((r.status === 'done') !== r.traced || r.ticked !== r.traced));

console.log('Specifica validate():');
for (const v of validation) console.log(`  ${v.item}: ${v.valid ? 'valid' : 'INVALID'}${v.errors.length ? ' errors=' + v.errors.join('; ') : ''}${v.warnings.length ? ' warnings=' + v.warnings.join('; ') : ''}`);
console.log('\nTrace (id | kind | spec status | tests pass/fail | traced)');
for (const r of rows) console.log(`  ${r.id.padEnd(9)} ${r.kind.padEnd(5)} ${String(r.status ?? '-').padEnd(8)} ${String(r.passing).padStart(2)}/${r.failing}  ${r.traced ? 'YES' : 'no '}  ${r.text.slice(0, 60)}`);
if (orphanTests.length) console.log(`\nTests naming ids that are not in the spec: ${orphanTests.map((t) => t.id).join(', ')}`);
if (statusDrift.length) console.log(`\nSpec status out of step with tests: ${statusDrift.map((r) => r.id).join(', ')}`);
console.log(`\nTRACE SCORE: ${traced}/${rows.length} = ${score}%`);

if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ project: basename(root), validation, rows, orphanTests, statusDrift: statusDrift.map((r) => r.id), traced, total: rows.length, score }, null, 2));
