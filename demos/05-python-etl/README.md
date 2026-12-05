# Demo 05 — Databricks-style purge job, bound parameter

A warehouse purge job interpolates its trigger's `batch_id` into a
`psycopg2` DELETE (R-DATA-01). The loop's first Python demo.

## 1. Approve the spec

`.specifica/purge-batch/`: R-DATA-01 (`%s` bound parameter), R-DATA-02 (missing
batch id refuses before any statement), design, tasks. Validates clean with
`@specifica/format`.

## 2. Find a skill

SkillsRegistry MCP: `search_skills` for "python psycopg2 parameterized query sql
injection remediation" → `get_skill` on `edintwi-postgresql`.
See `records/skills.json`.

## 3. Claim the work

Fresh `ticket-mcp` store: steward-signed project + issue (covers
`fp:warehouse-purge-find`, declared by `spec.md#R-DATA-01`), `claim_next`,
agent-alpha's signed claim, the skill note, `in_progress`.

## 4. Check the change

```sh
cognium scan ./src --severity high            # exit 1: sql_injection critical (CWE-89)
cognium recheck . --changed src/purge.py -o records/before.json
# ... apply the fix: execute("... %s", (batch_id,)) + presence guard ...
cognium recheck . --changed src/purge.py --baseline records/before.json -o records/after.json
# → gone:1, stillPresent:0, newHigh:0, noNewHigh: pass
cognium scan ./src --severity high            # exit 0
cognium scan ./src --format sarif -o records/results.sarif   # 0 results
```

## 5. Close on evidence

Linked change → `in_review` → release → `findings.seen` (gone) → engine evidence
(digest of `records/after.json`) → merged → evidence on the change → the chain
closes change and issue. 15 events; `records/sc-log.jsonl` holds them all.

## Replay

```sh
scripts/replay.sh 05-python-etl
```
