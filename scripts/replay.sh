#!/bin/sh
# replay.sh — re-run a loop demo fresh in a temp directory, asserting each step.
# Usage: scripts/replay.sh 01-js-sqli|02-java-sqli|03-js-cmdi|all
# Needs: node, git (this clone: vulnerable sources come from the demo tags),
#   ticket-mcp (TICKET_MCP or PATH), cognium (COGNIUM_BIN or PATH), network for skills.
set -u

ROOT=$(cd "$(dirname "$0")/.." && pwd)
TICKET_MCP=${TICKET_MCP:-$(command -v ticket-mcp || true)}
COGNIUM_BIN=${COGNIUM_BIN:-$(command -v cognium || true)}

fail() { echo "FAIL: $1" >&2; exit 1; }
need() { command -v "$1" >/dev/null 2>&1 || fail "need $1"; }
need node; need git
[ -n "$TICKET_MCP" ] || fail "need ticket-mcp (TICKET_MCP or PATH)"
[ -n "$COGNIUM_BIN" ] || fail "need cognium (COGNIUM_BIN or PATH)"
[ -d "$ROOT/scripts/node_modules" ] || { (cd "$ROOT/scripts" && npm ci) || fail "npm ci in scripts/"; }

run_demo() {
  D=$1  # e.g. 01-js-sqli
  N=$(echo "$D" | cut -d- -f1)
  case "$D" in
    01-js-sqli)
      SRC="src/orders.js"; SPEC="orders-sql-bound-params"
      QUERY="sql injection parameterized query remediation"
      export SC_PROJECT_ID=pj_01KLOOPDEMO000000000001 SC_PROJECT_NAME=loop-demo
      export SC_ISSUE=tk_01KLOOPSQL00000000000001 SC_CHANGE=tk_01KLOOPCHG00000000000001
      export SC_TITLE="Customer input interpolated into orders SQL (R-SQL-01)" SC_SEVERITY=high
      export SC_COVERS=fp:sql-orders-find SC_CLUSTER=ck:sql-orders
      export SC_SPEC_REF=demos/01-js-sqli/.specifica/orders-sql-bound-params/spec.md#R-SQL-01
      export SC_CHANGE_TITLE="Bound parameter in findOrders (R-SQL-01)" SC_PR=1
      export SC_WIP="patching findOrders" SC_SUMMARY="R-SQL-01 done: bound parameter"
      ;;
    02-java-sqli)
      SRC="src/OrderController.java"; SPEC="orders-sql-bound-params"
      QUERY="java preparedstatement sql injection spring remediation"
      export SC_PROJECT_ID=pj_01KLOOPJAVA000000000001 SC_PROJECT_NAME=java-orders
      export SC_ISSUE=tk_01KLOOPJSQL0000000000001 SC_CHANGE=tk_01KLOOPJCHG0000000000001
      export SC_TITLE="Customer input interpolated into orders SQL (R-JAVA-01)" SC_SEVERITY=critical
      export SC_COVERS=fp:java-orders-find SC_CLUSTER=ck:java-orders
      export SC_SPEC_REF=demos/02-java-sqli/.specifica/orders-sql-bound-params/spec.md#R-JAVA-01
      export SC_CHANGE_TITLE="PreparedStatement in find (R-JAVA-01)" SC_PR=2
      export SC_WIP="patching OrderController" SC_SUMMARY="R-JAVA-01 done: PreparedStatement"
      ;;
    03-js-cmdi)
      SRC="src/convert.js"; SPEC="convert-no-shell"
      QUERY="command injection execFile argument vector nodejs remediation"
      export SC_PROJECT_ID=pj_01KLOOPCMDI000000000001 SC_PROJECT_NAME=thumbor-local
      export SC_ISSUE=tk_01KLOOPCMDI000000000001 SC_CHANGE=tk_01KLOOPCMDC000000000001
      export SC_TITLE="User input interpolated into shell command (R-CMD-01)" SC_SEVERITY=critical
      export SC_COVERS=fp:convert-cmdi-find SC_CLUSTER=ck:convert-cmdi
      export SC_SPEC_REF=demos/03-js-cmdi/.specifica/convert-no-shell/spec.md#R-CMD-01
      export SC_CHANGE_TITLE="execFile argument vector in convert (R-CMD-01)" SC_PR=3
      export SC_WIP="patching convert" SC_SUMMARY="R-CMD-01 done: execFile argv"
      ;;
    *) fail "unknown demo $D" ;;
  esac

  W=$(mktemp -d)/demo; mkdir -p "$W"; cp -r "$ROOT/demos/$D/." "$W/"
  export SC_STORE="$W/sc-store" TICKET_MCP
  TAGB="demo-$N-before"; TAGA="demo-$N-after"

  echo "== $D: spec validates"
  node --input-type=module -e "
    import { readFileSync } from 'node:fs';
    import { createRequire } from 'node:module';
    const require = createRequire('$ROOT/scripts/package.json');
    const f = require('@specifica/format');
    const d = '$W/.specifica/$SPEC/';
    const v = f.validate({ spec: readFileSync(d + 'spec.md', 'utf8'), design: readFileSync(d + 'design.md', 'utf8'), tasks: readFileSync(d + 'tasks.md', 'utf8') });
    if (!v.valid) { console.error(JSON.stringify(v)); process.exit(1); }
    console.log('spec valid');
  " || fail "spec"

  echo "== $D: skill answers"
  SKILL_SLUG=$(node --input-type=module -e "
    const res = await fetch('https://api.skillsregistry.net/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'search_skills', arguments: { query: '$QUERY' } } }) });
    const raw = await res.text();
    const data = raw.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).filter(Boolean);
    const body = JSON.parse(data.length ? data[data.length - 1] : raw);
    const t = JSON.parse(body.result.content[0].text);
    if (!t.results || !t.results.length) process.exit(1);
    console.log(t.results[0].slug);
  ") || fail "skill search"
  echo "skill: $SKILL_SLUG"
  export SC_SKILL="Skill: $SKILL_SLUG (replay)"

  echo "== $D: vulnerable scan exits 1"
  git -C "$ROOT" show "$TAGB:demos/$D/$SRC" > "$W/$SRC" || fail "before tag"
  (cd "$W" && "$COGNIUM_BIN" scan ./src --severity high >/dev/null 2>&1)
  [ $? -eq 1 ] || fail "before-scan exit"
  (cd "$W" && "$COGNIUM_BIN" recheck . --changed "$SRC" -o before.json >/dev/null 2>&1) || fail "baseline"

  echo "== $D: claim and start"
  node "$ROOT/scripts/sc-loop.mjs" open | tail -n 2

  echo "== $D: fix, recheck gone, scan clean"
  git -C "$ROOT" show "$TAGA:demos/$D/$SRC" > "$W/$SRC" || fail "after tag"
  (cd "$W" && "$COGNIUM_BIN" recheck . --changed "$SRC" --baseline before.json -o after.json >/dev/null 2>&1) || fail "recheck"
  node -e "
    const a = require('$W/after.json');
    if (a.summary.gone !== 1 || a.summary.newHigh !== 0 || a.noNewHigh !== 'pass') { console.error(JSON.stringify(a.summary)); process.exit(1); }
    console.log('recheck:', JSON.stringify(a.summary));
  " || fail "verdicts"
  (cd "$W" && "$COGNIUM_BIN" scan ./src --severity high >/dev/null 2>&1)
  [ $? -eq 0 ] || fail "after-scan exit"

  echo "== $D: evidence and close"
  SHAB="sha:$(git -C "$ROOT" show "$TAGB:demos/$D/$SRC" | shasum -a 256 | cut -d' ' -f1)"
  SHAA="sha:$(shasum -a 256 "$W/$SRC" | cut -d' ' -f1)"
  DGA="sha256:$(shasum -a 256 "$W/after.json" | cut -d' ' -f1)"
  node "$ROOT/scripts/sc-loop.mjs" close "$SHAB" "$SHAA" "sha256:replay" "$DGA" | tail -n 3
  node "$ROOT/scripts/export-log.mjs" --data "$SC_STORE" --out "$W/sc-log.jsonl" >/dev/null || fail "export"
  node -e "
    const fs = require('fs'), crypto = require('crypto');
    const log = fs.readFileSync('$W/sc-log.jsonl', 'utf8').trim().split('\n').map(JSON.parse);
    const c = (e) => (typeof e.content === 'string' ? JSON.parse(e.content) : e.content);
    const dg = 'sha256:' + crypto.createHash('sha256').update(fs.readFileSync('$W/after.json')).digest('hex');
    const ev = log.map(c).find((x) => x.record_digest);
    if (log.length !== 15 || !ev || ev.record_digest !== dg) { console.error('events=' + log.length); process.exit(1); }
    console.log('log: 15 events, evidence digest matches after.json');
  " || fail "log"
  echo "PASS $D"
}

case "${1:-}" in
  all) run_demo 01-js-sqli; run_demo 02-java-sqli; run_demo 03-js-cmdi ;;
  01-js-sqli|02-java-sqli|03-js-cmdi) run_demo "$1" ;;
  *) echo "usage: scripts/replay.sh 01-js-sqli|02-java-sqli|03-js-cmdi|all" >&2; exit 2 ;;
esac
