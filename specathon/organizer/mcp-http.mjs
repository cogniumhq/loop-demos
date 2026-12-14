// mcp-http.mjs — call one tool on a SharedContext service over HTTP MCP and print the result as JSON.
//   node mcp-http.mjs <url> <tool> '<json arguments>'      e.g. node mcp-http.mjs http://127.0.0.1:7411/mcp next '{}'
//   node mcp-http.mjs <url> --list                          lists the tools
// Exit code 0 on success, 3 when the tool answered isError, 2 on a transport error.
const [url, tool, argsJson = '{}'] = process.argv.slice(2);
const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
if (process.env.SC_BEARER) headers.authorization = `Bearer ${process.env.SC_BEARER}`;
let session = null;
async function rpc(method, params, id = 1) {
  const h = { ...headers };
  if (session) h['mcp-session-id'] = session;
  const res = await fetch(url, { method: 'POST', headers: h, body: JSON.stringify({ jsonrpc: '2.0', id, method, params }) });
  session = res.headers.get('mcp-session-id') ?? session;
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 400)}`);
  const line = text.split('\n').find((l) => l.startsWith('data: '));
  return JSON.parse(line ? line.slice(6) : text);
}
try {
  await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'specathon-kit', version: '0.1' } });
  const h = { ...headers };
  if (session) h['mcp-session-id'] = session;
  await fetch(url, { method: 'POST', headers: h, body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) });
  if (tool === '--list') {
    const r = await rpc('tools/list', {}, 2);
    console.log(JSON.stringify(r.result.tools.map((t) => t.name)));
  } else {
    const r = await rpc('tools/call', { name: tool, arguments: JSON.parse(argsJson) }, 2);
    if (r.error) { console.log(JSON.stringify(r.error)); process.exit(3); }
    const text = (r.result?.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('\n');
    let out;
    try { out = JSON.parse(text); } catch { out = text; }
    console.log(JSON.stringify(r.result?.structuredContent ?? out));
    if (r.result?.isError) process.exit(3);
  }
} catch (e) {
  console.error(String(e.message ?? e));
  process.exit(2);
}
