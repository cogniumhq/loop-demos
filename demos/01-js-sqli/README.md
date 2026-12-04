# Demo 01 — Node SQL injection, bound parameter

An orders lookup interpolates `req.query.customer` into SQL. One requirement
(R-SQL-01), one critical CWE-89, one fix, closed on the re-check's evidence.

## 1. Approve the spec

`.specifica/orders-sql-bound-params/` holds `spec.md` (R-SQL-01: customer input
reaches SQL as a bound parameter, R-SQL-02: 400 on missing input), `design.md`
(`$1` placeholder, validate-then-query), and `tasks.md` (the build order).

```sh
node -e "import('@specifica/format').then(async (f) => { /* validate({spec, design, tasks}) */ })"
# → {"valid":true,"errors":[],"warnings":[]}
```

## 2. Find a skill

Over the hosted SkillsRegistry MCP (`https://api.skillsregistry.net/mcp`, reads
need no auth): `search_skills` for "sql injection parameterized query
remediation", then `get_skill` on the pick. Answered
`vini-cius-mcp-sqlserver` 1.0.0, verification tier `verified`, trust badge
`upstream`. See `records/skills.json`.

## 3. Claim the work

Against a fresh `ticket-mcp` store (default policy, fixture keys):

```
project.created → seq 1        (steward; declaration_ref points at spec.md#R-SQL-01)
node.created    → seq 2        (the issue, covers fp:sql-orders-find)
claim_next      → reservation  (agent-alpha)
claim           → seq 3        (signed by agent-alpha, intent fix)
note            → seq 4        (working: the skill above)
move            → seq 5        (ready → in_progress)
```

## 4. Check the change

```sh
cognium scan ./src --severity high            # exit 1: sql_injection critical (CWE-89)
cognium recheck . --changed src/orders.js -o records/before.json
# ... apply the fix: pool.query('... $1', [customer]) + 400 guard ...
cognium recheck . --changed src/orders.js --baseline records/before.json -o records/after.json
# → gone:1, stillPresent:0, newHigh:0, noNewHigh: pass
cognium scan ./src --severity high            # exit 0
cognium scan ./src --format sarif -o records/results.sarif   # 0 results
```

## 5. Close on evidence

The agent lands a linked change, the engine's after-run attaches as evidence
(record digest = sha256 of `records/after.json`), the change merges, and the
reaction chain closes change and issue: 15 events, verified by `close` returning
the evidence. Full log: `records/sc-log.jsonl`.

## Replay

```sh
scripts/replay.sh 01-js-sqli
```
