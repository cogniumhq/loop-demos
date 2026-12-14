#!/bin/sh
# replay.sh — re-run a loop demo fresh in a temp directory, asserting each step.
# Usage: scripts/replay.sh <demo>|all (see below)
# Needs: node, git (this clone: vulnerable sources come from the demo tags),
#   ticket-mcp (TICKET_MCP or PATH), network for skills; engine demos also need
#   cognium (COGNIUM_BIN or PATH).
set -u

ROOT=$(cd "$(dirname "$0")/.." && pwd)
TICKET_MCP=${TICKET_MCP:-$(command -v ticket-mcp || true)}
COGNIUM_BIN=${COGNIUM_BIN:-$(command -v cognium || true)}

fail() { echo "FAIL: $1" >&2; exit 1; }
need() { command -v "$1" >/dev/null 2>&1 || fail "need $1"; }
need node; need git
[ -n "$TICKET_MCP" ] || fail "need ticket-mcp (TICKET_MCP or PATH)"
[ -d "$ROOT/scripts/node_modules" ] || { (cd "$ROOT/scripts" && npm ci) || fail "npm ci in scripts/"; }

run_demo() {
  D=$1  # e.g. 01-js-sqli
  N=$(echo "$D" | cut -d- -f1)
  case "$D" in
    01-js-sqli)
      SRC="src/orders.js"; SPEC="orders-sql-bound-params"; CHECK="engine"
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
      SRC="src/OrderController.java"; SPEC="orders-sql-bound-params"; CHECK="engine"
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
      SRC="src/convert.js"; SPEC="convert-no-shell"; CHECK="engine"
      QUERY="command injection execFile argument vector nodejs remediation"
      export SC_PROJECT_ID=pj_01KLOOPCMDI000000000001 SC_PROJECT_NAME=thumbor-local
      export SC_ISSUE=tk_01KLOOPCMDI000000000001 SC_CHANGE=tk_01KLOOPCMDC000000000001
      export SC_TITLE="User input interpolated into shell command (R-CMD-01)" SC_SEVERITY=critical
      export SC_COVERS=fp:convert-cmdi-find SC_CLUSTER=ck:convert-cmdi
      export SC_SPEC_REF=demos/03-js-cmdi/.specifica/convert-no-shell/spec.md#R-CMD-01
      export SC_CHANGE_TITLE="execFile argument vector in convert (R-CMD-01)" SC_PR=3
      export SC_WIP="patching convert" SC_SUMMARY="R-CMD-01 done: execFile argv"
      ;;
    04-java-erp)
      SRC="src/InvoiceLookup.java"; SPEC="invoice-docno"; CHECK="engine"
      QUERY="java preparedstatement sql injection remediation"
      export SC_PROJECT_ID=pj_01KLOOPERP000000000001 SC_PROJECT_NAME=erp-invoices
      export SC_ISSUE=tk_01KLOPERPI0000000000001 SC_CHANGE=tk_01KLOPERPC0000000000001
      export SC_TITLE="Document number interpolated into C_Invoice SQL (R-ERP-01)" SC_SEVERITY=critical
      export SC_COVERS=fp:erp-invoice-find SC_CLUSTER=ck:erp-invoice
      export SC_SPEC_REF=demos/04-java-erp/.specifica/invoice-docno/spec.md#R-ERP-01
      export SC_CHANGE_TITLE="Bound parameter in grandTotalOf (R-ERP-01)" SC_PR=4
      export SC_WIP="patching InvoiceLookup" SC_SUMMARY="R-ERP-01 done: bound parameter"
      ;;
    05-python-etl)
      SRC="src/purge.py"; SPEC="purge-batch"; CHECK="engine"
      QUERY="python psycopg2 parameterized query sql injection remediation"
      export SC_PROJECT_ID=pj_01KLOOPDATA000000000001 SC_PROJECT_NAME=warehouse-jobs
      export SC_ISSUE=tk_01KLOPDATA0000000000001 SC_CHANGE=tk_01KLOOPDATC000000000001
      export SC_TITLE="Batch id interpolated into warehouse DELETE (R-DATA-01)" SC_SEVERITY=critical
      export SC_COVERS=fp:warehouse-purge-find SC_CLUSTER=ck:warehouse-purge
      export SC_SPEC_REF=demos/05-python-etl/.specifica/purge-batch/spec.md#R-DATA-01
      export SC_CHANGE_TITLE="Bound parameter in purge_batch (R-DATA-01)" SC_PR=5
      export SC_WIP="patching purge_batch" SC_SUMMARY="R-DATA-01 done: bound parameter"
      ;;
    06-php-lms)
      SRC="src/orders.php"; SPEC="orders-dml"; CHECK="local"
      QUERY="moodle dml placeholders sql injection remediation php"
      export SC_PROJECT_ID=pj_01KLOOPLMS000000000001 SC_PROJECT_NAME=shop-orders
      export SC_ISSUE=tk_01KLOOPLMSI0000000000001 SC_CHANGE=tk_01KLOOPLMSC000000000001
      export SC_TITLE="Customer interpolated into DML SQL (R-LMS-01)" SC_SEVERITY=high
      export SC_COVERS=fp:lms-orders-find SC_CLUSTER=ck:lms-orders
      export SC_SPEC_REF=demos/06-php-lms/.specifica/orders-dml/spec.md#R-LMS-01
      export SC_CHANGE_TITLE="DML placeholder in local_orders_find (R-LMS-01)" SC_PR=6
      export SC_WIP="patching local_orders_find" SC_SUMMARY="R-LMS-01 done: placeholder"
      ;;
    07-web-a11y)
      SRC="src/signup.html"; SPEC="signup-labels"; CHECK="local"
      QUERY="accessible form labels wcag remediation"
      export SC_PROJECT_ID=pj_01KLOOPA11Y000000000001 SC_PROJECT_NAME=newsletter
      export SC_ISSUE=tk_01KLOOPA11Y00000000001 SC_CHANGE=tk_01KLOOPA11C000000000001
      export SC_TITLE="Email input has no label (R-A11Y-01)" SC_SEVERITY=high
      export SC_COVERS=fp:signup-label-find SC_CLUSTER=ck:signup-label
      export SC_SPEC_REF=demos/07-web-a11y/.specifica/signup-labels/spec.md#R-A11Y-01
      export SC_CHANGE_TITLE="Label on signup email (R-A11Y-01)" SC_PR=7
      export SC_WIP="patching signup.html" SC_SUMMARY="R-A11Y-01 done: labelled"
      ;;
    *) fail "unknown demo $D" ;;
  esac

  if [ "$CHECK" = "engine" ]; then
    [ -n "$COGNIUM_BIN" ] || fail "need cognium (COGNIUM_BIN or PATH)"
  fi
  W=$(mktemp -d)/demo; mkdir -p "$W"; cp -r "$ROOT/demos/$D/." "$W/"
  export SC_STORE="$W/sc-store" TICKET_MCP
  TAGB="demo-$N-before"; TAGA="demo-$N-after"
  if [ "$CHECK" = "local" ] && [ -f "$W/package.json" ]; then
    (cd "$W" && npm ci) || fail "demo deps"
  fi

  echo "== $D: spec validates"
  node --input-type=module -e "
    import { readFileSync } from 'node:fs';
    const f = await import('$ROOT/scripts/node_modules/@specifica/format/dist/index.js');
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

  echo "== $D: vulnerable check exits 1"
  git -C "$ROOT" show "$TAGB:demos/$D/$SRC" > "$W/$SRC" || fail "before tag"
  if [ "$CHECK" = "engine" ]; then
    (cd "$W" && "$COGNIUM_BIN" scan ./src --severity high >/dev/null 2>&1)
    [ $? -eq 1 ] || fail "before-scan exit"
    (cd "$W" && "$COGNIUM_BIN" recheck . --changed "$SRC" -o before.json >/dev/null 2>&1) || fail "baseline"
  else
    (cd "$W" && node check.mjs "$SRC" --out before.json >/dev/null 2>&1)
    [ $? -eq 1 ] || fail "before-check exit"
  fi

  echo "== $D: claim and start"
  node "$ROOT/scripts/sc-loop.mjs" open | tail -n 2

  echo "== $D: fix, check clean"
  git -C "$ROOT" show "$TAGA:demos/$D/$SRC" > "$W/$SRC" || fail "after tag"
  if [ "$CHECK" = "engine" ]; then
    (cd "$W" && "$COGNIUM_BIN" recheck . --changed "$SRC" --baseline before.json -o after.json >/dev/null 2>&1) || fail "recheck"
    node -e "
      const a = require('$W/after.json');
      if (a.summary.gone !== 1 || a.summary.newHigh !== 0 || a.noNewHigh !== 'pass') { console.error(JSON.stringify(a.summary)); process.exit(1); }
      console.log('recheck:', JSON.stringify(a.summary));
    " || fail "verdicts"
    (cd "$W" && "$COGNIUM_BIN" scan ./src --severity high >/dev/null 2>&1)
    [ $? -eq 0 ] || fail "after-scan exit"
  else
    (cd "$W" && node check.mjs "$SRC" --out after.json >/dev/null 2>&1)
    [ $? -eq 0 ] || fail "after-check exit"
    node -e "
      const a = require('$W/after.json');
      if (a.summary.fail !== 0) { console.error(JSON.stringify(a.summary)); process.exit(1); }
      console.log('check:', JSON.stringify(a.summary));
    " || fail "verdicts"
  fi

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

run_team() {  # demo 08: a whole team on one team server (needs sharedcontext-service and sharedcontext-steward too)
  command -v sharedcontext-service >/dev/null 2>&1 || fail "need sharedcontext-service (cargo install --locked sharedcontext)"
  [ -n "$COGNIUM_BIN" ] || fail "need cognium (COGNIUM_BIN or PATH)"
  W=$(mktemp -d)/team
  "$ROOT/specathon/run-team-sample.sh" "$W" >/dev/null 2>&1 || fail "team run"
  T="$W/transcript.md"
  grep -q 'TRACE SCORE: 0/15 = 0%' "$T" || fail "trace does not start at 0"
  grep -q 'claim refused: already_claimed' "$T" || fail "double claim not refused"
  grep -q 'close refused: no_findings_seen_for_run' "$T" || fail "close before CI not refused"
  grep -q 'TRACE SCORE: 15/15 = 100%' "$T" || fail "trace not 100%"
  [ "$(awk '/## 6. Round 3/,/## 7/' "$T" | grep -c '^done ')" = 7 ] || fail "not every issue closed on evidence"
  grep -q 'Suppressed 3 finding' "$T" || fail "gate"
  grep -q 'edge-001 overlapping booking -> 409' "$T" || fail "smoke edge-001"
  grep -q 'Booked until 20 Dec 2026, 12:00' "$T" || fail "smoke edge-008"
  grep -q '"studentsWhoClosedOnEvidence": 3' "$T" || fail "work log"
  echo "PASS 08-team-labloan ($T)"
}

case "${1:-}" in
  all) run_demo 01-js-sqli; run_demo 02-java-sqli; run_demo 03-js-cmdi; run_demo 04-java-erp; run_demo 05-python-etl; run_demo 06-php-lms; run_demo 07-web-a11y; run_team ;;
  01-js-sqli|02-java-sqli|03-js-cmdi|04-java-erp|05-python-etl|06-php-lms|07-web-a11y) run_demo "$1" ;;
  08-team-labloan) run_team ;;
  *) echo "usage: scripts/replay.sh 01-js-sqli|02-java-sqli|03-js-cmdi|04-java-erp|05-python-etl|06-php-lms|07-web-a11y|08-team-labloan|all" >&2; exit 2 ;;
esac
