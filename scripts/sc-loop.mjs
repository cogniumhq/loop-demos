// sc-loop.mjs — the SharedContext leg of a loop demo. Phase 'open' creates the
// project, the issue, claims it and starts work; phase 'close' lands the change,
// the engine evidence and the close. Everything demo-specific comes from env:
//   SC_STORE SC_PROJECT_ID SC_PROJECT_NAME SC_ISSUE SC_CHANGE SC_TITLE SC_SEVERITY
//   SC_COVERS(comma) SC_CLUSTER SC_SPEC_REF SC_SKILL SC_CHANGE_TITLE SC_PR
// TICKET_MCP names the server binary; NOSTR_TOOLS names a node_modules dir with
// nostr-tools (or set NODE_PATH). Demo keys are SharedContext's public fixture
// keys — throwaway, never real credentials.
// Usage:
//   node sc-loop.mjs open
//   node sc-loop.mjs close <sha-before> <sha-after> <digest-before> <digest-after>
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { finalizeEvent, getPublicKey } = require('nostr-tools');

const phase = process.argv[2];
const BIN = process.env.TICKET_MCP || 'ticket-mcp';
const DATA = process.env.SC_STORE;
const ISSUE = process.env.SC_ISSUE;
const CHANGE = process.env.SC_CHANGE;
const PROJECT_ID = process.env.SC_PROJECT_ID;
if (!DATA || !ISSUE || !CHANGE || !PROJECT_ID) {
  console.error('set SC_STORE SC_PROJECT_ID SC_ISSUE SC_CHANGE (plus titles, covers, spec ref)');
  process.exit(2);
}

const sk = (seed) => new Uint8Array(createHash('sha256').update(seed).digest());
const KEYS = {
  steward: sk('wg-fixture-steward-a'),
  system: sk('wg-fixture-system'),
  agent: sk('wg-fixture-agent-alpha'),
  adapter: sk('wg-fixture-adapter-github'),
};
const PUB = Object.fromEntries(Object.entries(KEYS).map(([k, v]) => [k, getPublicKey(v)]));

const child = spawn(BIN, ['--data', DATA, '--system-seed', 'wg-fixture-system'], { stdio: ['pipe', 'pipe', 'pipe'] });
let stderr = '';
child.stderr.on('data', (d) => { stderr += d.toString(); });
let buf = '';
let nextId = 1;
const pending = new Map();
child.stdout.on('data', (d) => {
  buf += d.toString();
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, i).trim();
    buf = buf.slice(i + 1);
    if (!line) continue;
    const msg = JSON.parse(line);
    if (msg.id !== undefined && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  }
});
const call = (method, params) => new Promise((resolve, reject) => {
  const id = nextId++;
  const timer = setTimeout(() => { pending.delete(id); reject(new Error(`timeout ${method}`)); }, 10000);
  pending.set(id, (msg) => { clearTimeout(timer); resolve(msg); });
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
});
const tcall = async (name, args) => {
  const r = await call('tools/call', { name, arguments: args });
  return r.result ?? r.error;
};
const text = (r) => { try { return JSON.parse(r.content[0].text); } catch { return r; } };
const deepCanon = (v) => {
  if (Array.isArray(v)) return `[${v.map(deepCanon).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${deepCanon(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
};
let cid = 0;
const signAs = (who, w, project, node, content) => {
  const now = Math.floor(Date.now() / 1000);
  const tags = [[ 'w', w ]];
  if (node) tags.push(['n', node]);
  tags.push(['j', project], ['c', `loop-${++cid}`], ['v', '1']);
  return finalizeEvent({ pubkey: PUB[who], created_at: now, kind: 7411, tags, content: deepCanon(content) }, KEYS[who]);
};
const submit = async (label, ev) => {
  const r = text(await tcall('submit', { event: ev }));
  console.log(`${label}: seq=${r.result?.seq ?? r.seq} dup=${r.duplicate} ${r.reason ? 'REFUSED ' + r.reason : ''} rx=${(r.result?.reactions ?? r.reactions ?? []).map((x) => x.w + '@' + x.node).join(',')}`);
  return r;
};
const draftSign = async (label, tool, who, args) => {
  const d = text(await tcall('draft', { tool, pubkey: PUB[who], args }));
  if (!d.unsigned) { console.log(`${label}: DRAFT REFUSED`, JSON.stringify(d).slice(0, 160)); return null; }
  const signed = finalizeEvent({ ...d.unsigned, content: d.unsigned.content }, KEYS[who]);
  const r = text(await tcall(tool, { event: signed }));
  console.log(`${label}: seq=${r.result?.seq ?? r.seq} ${r.reason ? 'REFUSED ' + r.reason : ''}`);
  return r;
};

await call('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'loop', version: '0' } });
child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized', params: {} }) + '\n');

const E = (k, d = '') => process.env[k] ?? d;
const PROJECT = PROJECT_ID;
const COVERS = E('SC_COVERS', 'fp:finding-1').split(',').map((s) => s.trim()).filter(Boolean);

if (phase === 'open') {
  const pc = await submit('project.created', signAs('steward', 'project.created', PROJECT, null,
    { name: E('SC_PROJECT_NAME', 'loop-demo'), policy_ref: 'sha256:demo', repo: { host: 'github.com', owner: 'cogniumhq', name: 'loop-demos' }, default_branch: 'main' }));
  console.log('PROJECT=' + (pc.project ?? pc.result?.project ?? PROJECT));
  const now = Math.floor(Date.now() / 1000);
  await submit('issue created', signAs('steward', 'node.created', PROJECT, ISSUE,
    { kind: 'issue', title: E('SC_TITLE', 'Demo issue'), severity: E('SC_SEVERITY', 'high'), fp_scheme: 'fp-v0', covers: COVERS, cluster_key: E('SC_CLUSTER', 'ck:demo'), origin: { source: 'run', ref: 'run-before' }, opened_at: { sha: 'sha-before', run_id: 'run-before', at: now }, declaration_ref: E('SC_SPEC_REF', 'spec.md') }));
  const cn = text(await tcall('claim_next', { pubkey: PUB.agent }));
  console.log('claim_next:', cn.draft ? `reserved ${cn.draft}` : JSON.stringify(cn).slice(0, 160));
  const node = cn.node ?? cn.reserved?.node ?? ISSUE;
  await draftSign('claim sign+submit', 'claim', 'agent', { node, intent: 'fix' });
  await draftSign('note (skill)', 'note', 'agent', { node, layer: 'working', text: E('SC_SKILL', 'Skill noted') });
  await draftSign('move in_progress', 'move', 'agent', { node, from: 'ready', to_state: 'in_progress', reason: E('SC_WIP', 'patching') });
  const st = text(await tcall('state', { node }));
  console.log(`state: ${st.state} claim=${st.claim?.holder === PUB.agent ? 'agent-alpha' : st.claim?.holder}`);
} else {
  const [shaB, shaA, dgB, dgA] = process.argv.slice(3);
  const pr = Number(E('SC_PR', '1'));
  await submit('change created', signAs('agent', 'node.created', PROJECT, CHANGE,
    { kind: 'change', title: E('SC_CHANGE_TITLE', 'Demo fix'), for: [ISSUE], pr: { host: 'github.com', owner: 'cogniumhq', repo: 'loop-demos', number: pr }, base_sha: shaB, head_sha: shaA, origin: { source: 'agent', ref: 'agent-alpha' } }));
  await draftSign('move in_review', 'move', 'agent', { node: ISSUE, from: 'in_progress', to_state: 'in_review' });
  await draftSign('release done', 'release', 'agent', { node: ISSUE, reason: 'done' });
  await submit('findings.seen gone', signAs('system', 'findings.seen', PROJECT, ISSUE, { run_id: 'run-after', sha: shaA, seen: [], gone: COVERS, fp_scheme: 'fp-v0' }));
  await submit('evidence issue', signAs('system', 'evidence.attached', PROJECT, ISSUE, { run_id: 'run-after', sha: shaA, stage: 'Build', coverage: 'full', confidence: 'bounded', record_digest: dgA, verdicts: COVERS.map((fp) => ({ finding_fp: fp, verdict: 'pass' })) }));
  await submit('external merged', signAs('adapter', 'change.external_event', PROJECT, CHANGE, { system: 'github', event: 'merged', head_sha: shaA, merge_sha: shaA, ref: `https://github.com/cogniumhq/loop-demos/pull/${pr}`, at: Math.floor(Date.now() / 1000) }));
  await submit('evidence change', signAs('system', 'evidence.attached', PROJECT, CHANGE, { run_id: 'run-after', sha: shaA, stage: 'Build', coverage: 'full', confidence: 'exact', record_digest: dgA, verdicts: COVERS.map((fp) => ({ finding_fp: fp, verdict: 'pass' })) }));
  const closed = text(await tcall('close', { node: ISSUE }));
  console.log('close:', JSON.stringify(closed.evidence ?? closed).slice(0, 220));
  await draftSign('summary note', 'note', 'agent', { node: ISSUE, layer: 'summary', text: `${E('SC_SUMMARY', 'Done')}; run-after ${shaA} clean (record ${dgA}).` });
  const stats = text(await tcall('stats', {}));
  console.log(`final: events=${stats.events} nodes=${stats.nodes}`);
}
child.kill();
await new Promise((r) => setTimeout(r, 400));
if (stderr.match(/error|panic|ERROR/i)) console.log('STDERR FLAGS:\n' + stderr.slice(0, 500));
