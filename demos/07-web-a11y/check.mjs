// check.mjs — the demo-07 check: axe-core's `label` rule over jsdom, one page.
// Any check can be the loop's evidence; this one is a real accessibility checker
// rather than the engine. One invocation checks one file (axe binds globals).
// Usage: node check.mjs <file.html> [--out record.json]
// Exit: 0 no violations, 1 violations, 2 usage error.
import { readFileSync, writeFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const arg = (k) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : undefined; };
const file = process.argv[2];
if (!file || file.startsWith('-')) { console.error('usage: node check.mjs <file.html> [--out record.json]'); process.exit(2); }

const dom = new JSDOM(readFileSync(file, 'utf8'));
globalThis.window = dom.window;
globalThis.document = dom.window.document;
const axe = (await import('axe-core')).default;
const res = await axe.run(dom.window.document, { runOnly: { type: 'rule', values: ['label'] } });

const record = {
  tool: `axe-core@${axe.version}`,
  file,
  rule: 'label',
  violations: res.violations.flatMap((v) => v.nodes.map((n) => ({ target: n.target, html: n.html }))),
  summary: { fail: res.violations.reduce((s, v) => s + v.nodes.length, 0), pass: res.passes.reduce((s, v) => s + v.nodes.length, 0) },
};
const out = arg('--out');
if (out) writeFileSync(out, JSON.stringify(record, null, 1) + '\n');
console.log(`${file}: label violations ${record.summary.fail}, passes ${record.summary.pass}`);
process.exit(record.summary.fail > 0 ? 1 : 0);
