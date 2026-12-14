// evidence.mjs — the team's evidence file for Track 1. Run in CI after tests, trace and scan:
//   node scripts/evidence.mjs --team "Team name" --app "App" --trace trace.json --scan scan.json --scan-log scan.log [--smoke pass|fail|pending] > evidence.json
// Every number comes from a file the run produced, so anyone can re-run it from the commit.
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const readJson = (p) => (p && existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null);

const trace = readJson(arg('trace', 'trace.json'));
const scan = readJson(arg('scan', 'scan.json'));
const config = readJson('cognium.config.json') ?? {};
const smoke = arg('smoke', 'pending'); // the peer smoke test, entered by whoever ran it

// Spec depth, counted from the trace rows (req and edge ids in .specifica).
const rows = trace?.rows ?? [];
const reqs = rows.filter((r) => r.kind === 'req').length;
const edges = rows.filter((r) => r.kind === 'edge').length;

// Gate: high and critical findings left after suppressions; every suppression needs a reason.
const highLeft = (() => {
  if (!scan) return null;
  let n = 0;
  for (const f of scan.results ?? []) for (const x of f.findings ?? f.sast_findings ?? []) if (['high', 'critical'].includes(String(x.severity).toLowerCase())) n++;
  return n + (scan.cross_file_taint_paths ?? []).length;
})();
const suppressions = config.suppressions ?? [];
const unjustified = suppressions.filter((s) => !s.reason || s.reason.trim().length < 20).length;
// cognium 5.2 leaves suppressed findings out of its JSON and SARIF, so the count comes from the console log.
const scanLog = arg('scan-log') && existsSync(arg('scan-log')) ? readFileSync(arg('scan-log'), 'utf8') : '';
const suppressedFindings = Number((scanLog.match(/Suppressed (\d+) finding/) || [])[1] ?? suppressions.length);

const git = (cmd) => { try { return execSync(cmd, { encoding: 'utf8' }).trim(); } catch { return ''; } };
const commits = git('git log --format=%cI').split('\n').filter(Boolean);

console.log(JSON.stringify({
  schema: 'cognium-specathon-track1-evidence@0.1',
  team: arg('team', 'unnamed'),
  app: arg('app', ''),
  commit: git('git rev-parse --short HEAD'),
  firstCommit: commits.at(-1) ?? null,
  lastCommit: commits[0] ?? null,
  evidence: {
    tracePercent: trace?.score ?? null, traced: trace?.traced ?? null, checks: trace?.total ?? null,
    requirements: reqs, edgeCases: edges,
    highFindingsLeft: highLeft, suppressionRules: suppressions.length, suppressions: suppressedFindings, unjustifiedSuppressions: unjustified,
    smoke,
  },
}, null, 2));
