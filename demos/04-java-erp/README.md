# Demo 04 — iDempiere-style invoice lookup, bound parameter

An ERP invoice lookup interpolates `documentNo` into a `C_Invoice` query
(R-ERP-01). Same loop as demo 01, in ERP clothing.

## 1. Approve the spec

`.specifica/invoice-docno/`: R-ERP-01 (bound `?` parameter), R-ERP-02 (blank
input returns empty without querying), design, tasks. Validates clean with
`@specifica/format`.

## 2. Find a skill

SkillsRegistry MCP: `search_skills` for "java preparedstatement sql injection
remediation" → `get_skill` on `vini-cius-mcp-sqlserver` 1.0.0 (verified).
See `records/skills.json`.

## 3. Claim the work

Fresh `ticket-mcp` store: steward-signed project + issue (covers
`fp:erp-invoice-find`, declared by `spec.md#R-ERP-01`), `claim_next`,
agent-alpha's signed claim, the skill note, `in_progress`.

## 4. Check the change

```sh
cognium scan ./src --severity high            # exit 1: sql_injection critical (CWE-89)
cognium recheck . --changed src/InvoiceLookup.java -o records/before.json
# ... apply the fix: PreparedStatement + blank guard ...
cognium recheck . --changed src/InvoiceLookup.java --baseline records/before.json -o records/after.json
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
scripts/replay.sh 04-java-erp
```
