// sc.mjs — the Specathon kit's SharedContext helper. Students need only Node 22: it makes keys,
// signs events (NIP-01 / BIP-340) and calls the team server's MCP tools.
//
//   node sc.mjs keygen <name>                       writes keys/<name>.key (0600) and prints the public key
//   node sc.mjs import <tasks.md> --as <name>       one issue per "- [ ] T<n> …" line; covers = the req/edge ids it names
//   node sc.mjs next --as <name>                    what is ready to claim
//   node sc.mjs claim-next --as <name>              reserve the next issue and sign the claim
//   node sc.mjs note <node> <text…> --as <name>     add a working note (commit, test names…)
//   node sc.mjs evidence --trace trace.json --run <id> --sha <sha> --as <system-key-name>
//                                                   CI bridge: post findings.seen + evidence.attached for every
//                                                   issue whose covered ids all pass (the team server's system key, held by college IT)
//   node sc.mjs close <node> --run <id>             ask the server to close an issue on that run's evidence
//   node sc.mjs claim <node> --as <name>           claim one named issue
//   node sc.mjs done <node> --run <id> --as <name> mark a task with no spec id done (a person)
//   node sc.mjs worklog --members s1:a1,s2:a2      per student (with their agent): claims, notes, closes on evidence
//   node sc.mjs board [--names a,b]                every issue with its state and holder
// Server: SC_URL (default http://127.0.0.1:7411/mcp). Keys live in ./keys (SC_KEYS to change).
import { schnorr } from '@noble/curves/secp256k1';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const URL_ = process.env.SC_URL ?? 'http://127.0.0.1:7411/mcp';
const KEYS = process.env.SC_KEYS ?? 'keys';
const argv = process.argv.slice(2);
const flag = (k) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : undefined; };
const positional = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--')));
const [cmd, ...rest] = positional;

// ---------- keys and signing ----------
function keyOf(name) {
  const p = join(KEYS, `${name}.key`);
  if (!existsSync(p)) throw new Error(`no key ${p}: run "node sc.mjs keygen ${name}"`);
  const sk = readFileSync(p, 'utf8').trim();
  return { sk, pk: bytesToHex(schnorr.getPublicKey(hexToBytes(sk))) };
}
function sign(unsigned, sk) {
  const { pubkey, created_at, kind, tags, content } = unsigned;
  const id = bytesToHex(sha256(new TextEncoder().encode(JSON.stringify([0, pubkey, created_at, kind, tags, content]))));
  return { id, pubkey, created_at, kind, tags, content, sig: bytesToHex(schnorr.sign(id, hexToBytes(sk))) };
}

// ---------- MCP over HTTP ----------
let session = null;
async function rpc(method, params) {
  const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
  if (session) headers['mcp-session-id'] = session;
  if (process.env.SC_BEARER) headers.authorization = `Bearer ${process.env.SC_BEARER}`;
  const res = await fetch(URL_, { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  session = res.headers.get('mcp-session-id') ?? session;
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`);
  const line = text.split('\n').find((l) => l.startsWith('data: '));
  return JSON.parse(line ? line.slice(6) : text);
}
let ready = false;
async function call(tool, args) {
  if (!ready) {
    await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'specathon-sc', version: '0.1' } });
    ready = true;
  }
  const r = await rpc('tools/call', { name: tool, arguments: args });
  if (r.error) throw new Error(`${tool}: ${JSON.stringify(r.error)}`);
  const text = (r.result?.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('\n');
  let out; try { out = JSON.parse(text); } catch { out = { text }; }
  out = r.result?.structuredContent ?? out;
  if (r.result?.isError) { const e = new Error(`${tool} refused: ${out.reason ?? out.unmet ?? ''}${out.hint ? ' (' + out.hint + ')' : ''}${out.detail ? ' ' + JSON.stringify(out.detail) : ''}`.trim()); e.out = out; throw e; }
  return out;
}
// Canonical JSON (keys sorted at every level, no spaces): the log refuses any other content (content_not_canonical).
const canon = (v) => Array.isArray(v) ? `[${v.map(canon).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}`
  : JSON.stringify(v);
// A raw event the client builds itself (node.created, findings.seen, evidence.attached) goes through `submit`.
let cid = Date.now() % 1e9;
async function project() {
  const s = await call('stats', {});
  if (s.project) return s.project;
  const d = await call('draft', { tool: 'note', pubkey: '0'.repeat(64), args: { node: 'tk_00000000000000000000000000', layer: 'working', text: 'x' } }).catch((e) => e.out);
  const j = d?.unsigned?.tags?.find((t) => t[0] === 'j');
  if (j) return j[1];
  throw new Error('cannot find the project id (stats has none)');
}
async function submitRaw(key, w, node, content) {
  const unsigned = {
    pubkey: key.pk, created_at: Math.floor(Date.now() / 1000), kind: 7411,
    tags: [['w', w], ...(node ? [['n', node]] : []), ['j', await project()], ['c', `kit-${++cid}`], ['v', '1']],
    content: canon(content),
  };
  return call('submit', { event: sign(unsigned, key.sk) });
}
async function signedTool(key, tool, args) {
  const d = await call('draft', { tool, pubkey: key.pk, args });
  return call(tool, { event: sign(d.unsigned, key.sk) });
}
const ULID = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function newNodeId() {
  let t = Date.now(), time = '';
  for (let i = 0; i < 10; i++) { time = ULID[t % 32] + time; t = Math.floor(t / 32); }
  let rand = '';
  for (let i = 0; i < 16; i++) rand += ULID[Math.floor(Math.random() * 32)];
  return `tk_${time}${rand}`;
}

// ---------- commands ----------
const as = () => keyOf(flag('as') ?? (() => { throw new Error('--as <name> is required'); })());
try {
  if (cmd === 'keygen') {
    const name = rest[0];
    mkdirSync(KEYS, { recursive: true });
    const p = join(KEYS, `${name}.key`);
    if (existsSync(p)) throw new Error(`${p} exists; not overwriting`);
    writeFileSync(p, bytesToHex(schnorr.utils.randomPrivateKey()) + '\n', { mode: 0o600 });
    console.log(keyOf(name).pk);
  } else if (cmd === 'pub') {
    console.log(keyOf(rest[0]).pk);
  } else if (cmd === 'import') {
    const key = as();
    const lines = readFileSync(rest[0], 'utf8').split('\n').filter((l) => /^- \[[ x]\] T\d+ /.test(l));
    for (const l of lines) {
      const tid = l.match(/T\d+/)[0];
      const title = l.replace(/^- \[[ x]\] /, '').trim();
      const covers = [...new Set(l.match(/(?:req|edge)-\d{3}/g) ?? [])].map((x) => `acc:${x}`);
      const node = newNodeId();
      const content = covers.length
        ? { kind: 'issue', title, body: `Specifica task ${tid}. Closes when every covered spec id has a passing test named after it.`, fp_scheme: 'fp-v0', covers, origin: { source: 'person', ref: `specifica:${tid}` } }
        : { kind: 'task', title, body: `Specifica task ${tid}. Names no spec id, so a person marks it done.`, origin: { source: 'person', ref: `specifica:${tid}` } };
      await submitRaw(key, 'node.created', node, content);
      console.log(`${tid}\t${node}\t${covers.length ? 'issue, covers ' + covers.join(' ') : 'task (no spec id: a person marks it done)'}`);
      await new Promise((r) => setTimeout(r, 3));
    }
  } else if (cmd === 'next') {
    const key = as();
    const r = await call('next', { viewer: key.pk });
    for (const n of r.next ?? []) console.log(`${n.node}\t${n.title ?? ''}`);
  } else if (cmd === 'claim-next') {
    const key = as();
    const r = await call('claim_next', { pubkey: key.pk, session: { agent_cli: 'specathon-kit', session_id: `${flag('as')}-${Date.now()}` } });
    if (!r.reserved) { console.log('nothing to claim'); process.exit(0); }
    await call('claim', { event: sign(r.unsigned, key.sk) });
    const n = await call('state', { node: r.reserved.node });
    console.log(`${n.id}\t${n.title}\t${flag('as')}`);
  } else if (cmd === 'claim') {
    const n = await signedTool(as(), 'claim', { node: rest[0], intent: 'fix' });
    console.log(`${rest[0]}\tclaimed`);
  } else if (cmd === 'done') {
    await submitRaw(as(), 'node.closed', rest[0], { outcome: 'done', evidence: { run_id: flag('run') ?? 'manual' } });
    const n = await call('state', { node: rest[0] });
    console.log(`${rest[0]}\t${n.state}`);
  } else if (cmd === 'worklog') {
    // --members student-a:agent-a,student-b:agent-b,…  (each student with their coding agent)
    const pairs = (flag('members') ?? '').split(',').filter(Boolean).map((p) => p.split(':'));
    const owner = {};
    for (const [st, ag] of pairs) { owner[keyOf(st).pk] = st; if (ag) owner[keyOf(ag).pk] = st; }
    const tally = Object.fromEntries(pairs.map(([st]) => [st, { claims: 0, notes: 0, closedOnEvidence: 0, tasksDone: 0 }]));
    const holder = {};
    const evs = (await call('subscribe', { after_seq: 0, limit: 5000 })).events ?? [];
    const kinds = {};
    for (const e of evs) {
      const who = owner[e.pubkey];
      const c = typeof e.content === 'string' ? JSON.parse(e.content) : e.content;
      if (e.w === 'node.created') kinds[e.node] = c?.kind;
      if (e.w === 'claim.taken' && who) { holder[e.node] = who; tally[who].claims++; }
      if (e.w === 'note.added' && who) tally[who].notes++;
      if (e.w === 'node.closed' && c?.outcome === 'done') {
        const by = holder[e.node] ?? who;
        if (!by) continue;
        if (kinds[e.node] === 'issue') tally[by].closedOnEvidence++; else tally[by].tasksDone++;
      }
    }
    const closers = Object.values(tally).filter((t) => t.closedOnEvidence > 0).length;
    console.log(JSON.stringify({ members: tally, studentsWhoClosedOnEvidence: closers }, null, 2));
  } else if (cmd === 'note') {
    const [node, ...words] = rest;
    const r = await signedTool(as(), 'note', { node, layer: 'working', text: words.join(' ') });
    console.log(`noted seq ${r.seq ?? r.result?.seq ?? ''}`);
  } else if (cmd === 'evidence') {
    const key = as();
    const trace = JSON.parse(readFileSync(flag('trace'), 'utf8'));
    const run = flag('run'), sha = flag('sha');
    const passing = new Set(trace.rows.filter((r) => r.traced).map((r) => `acc:${r.id}`));
    const failing = trace.rows.filter((r) => !r.traced).map((r) => `acc:${r.id}`);
    const board = (await call('subscribe', { after_seq: 0, limit: 5000 })).events ?? [];
    const issues = new Map();
    for (const e of board) {
      const c = typeof e.content === 'string' ? JSON.parse(e.content) : e.content;
      if (e.w === 'node.created' && c?.kind === 'issue') issues.set(e.node, c);
    }
    let skipped = 0;
    for (const [node, c] of issues) {
      if ((await call('state', { node })).state === 'done') { skipped++; continue; }
      const covers = c.covers ?? [];
      const gone = covers.filter((x) => passing.has(x)), seen = covers.filter((x) => !passing.has(x));
      await submitRaw(key, 'findings.seen', node, { run_id: run, sha, seen, gone, fp_scheme: 'fp-v0' });
      if (seen.length === 0) {
        await submitRaw(key, 'evidence.attached', node, {
          run_id: run, sha, stage: 'Build', coverage: 'full', confidence: 'exact', record_digest: `trace:${run}`,
          verdicts: covers.map((x) => ({ finding_fp: x, verdict: 'pass' })),
        });
        console.log(`${node}\t${c.title.slice(0, 50)}\tevidence: ${covers.length}/${covers.length} pass`);
      } else {
        console.log(`${node}\t${c.title.slice(0, 50)}\tstill failing: ${seen.join(' ')}`);
      }
    }
    if (skipped) console.log(`${skipped} issue(s) already done`);
    if (failing.length) console.log(`ids not yet traced: ${failing.join(' ')}`);
  } else if (cmd === 'close') {
    await call('close', { node: rest[0], run_id: flag('run') }).catch((e) => { if (!/duplicate/.test(e.message)) throw e; });
    const n = await call('state', { node: rest[0] });
    console.log(`${rest[0]}\t${n.state}`);
  } else if (cmd === 'board') {
    const evs = (await call('subscribe', { after_seq: 0, limit: 5000 })).events ?? [];
    const names = Object.fromEntries((flag('names') ?? '').split(',').filter(Boolean).map((n) => [keyOf(n).pk, n]));
    const ids = [...new Set(evs.filter((e) => e.w === 'node.created').map((e) => e.node))];
    for (const id of ids) {
      const n = await call('state', { node: id });
      if (n.kind !== 'issue') continue;
      const holder = n.claim?.holder ? (names[n.claim.holder] ?? n.claim.holder.slice(0, 8)) : '-';
      const closer = n.state === 'done' ? (names[(n.close_history ?? []).at(-1)?.by] ?? '') : '';
      console.log(`${String(n.state).padEnd(12)}${holder.padEnd(10)}${n.title}`);
    }
  } else {
    console.log(readFileSync(new URL(import.meta.url)).toString().split('\n').slice(0, 17).join('\n'));
  }
} catch (e) {
  console.error(String(e.message ?? e));
  process.exit(1);
}
