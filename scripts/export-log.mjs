// export-log.mjs — dump a ticket-mcp store's whole event log to JSONL.
// Usage: node export-log.mjs --data <store-dir> --out <log.jsonl>
// The log replays with: ticket-mcp --data <fresh-dir> --system-seed <seed> --load <log.jsonl>
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const arg = (k) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : undefined; };
const DATA = arg('--data');
const OUT = arg('--out');
const BIN = process.env.TICKET_MCP || 'ticket-mcp';
if (!DATA || !OUT) { console.error('usage: node export-log.mjs --data <store> --out <log.jsonl>'); process.exit(2); }

const child = spawn(BIN, ['--data', DATA, '--system-seed', 'wg-fixture-system'], { stdio: ['pipe', 'pipe', 'pipe'] });
child.stderr.on('data', () => {});
let buf = '';
let id = 1;
const pending = new Map();
child.stdout.on('data', (d) => {
  buf += d.toString();
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
    if (!line) continue;
    const m = JSON.parse(line);
    if (m.id !== undefined && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  }
});
const call = (method, params) => new Promise((res, rej) => {
  const my = id++;
  const t = setTimeout(() => rej(new Error('timeout ' + method)), 15000);
  pending.set(my, (m) => { clearTimeout(t); res(m); });
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: my, method, params }) + '\n');
});
await call('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'export', version: '0' } });
child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized', params: {} }) + '\n');
const r = await call('tools/call', { name: 'subscribe', arguments: { after_seq: 0, limit: 100000 } });
const body = JSON.parse(r.result.content[0].text);
const lines = body.events.map((e) => JSON.stringify(e)).join('\n') + '\n';
writeFileSync(OUT, lines);
console.log(`exported ${body.events.length} events to ${OUT}`);
child.kill();
