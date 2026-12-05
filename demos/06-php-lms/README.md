# Demo 06 — Moodle-style DML placeholders, committed lint

A Moodle-style plugin interpolates `$customer` into `get_records_sql`
(R-LMS-01). PHP has no Cognium Engine analyser, so this demo's check is
`check.mjs`: a small committed lint for exactly the pattern the requirement
names. The loop accepts any check as evidence — the close rule reads the
record, not the tool.

## 1. Approve the spec

`.specifica/orders-dml/`: R-LMS-01 (`?` placeholder + params array), R-LMS-02
(empty input returns no rows), design, tasks. Validates clean with
`@specifica/format`.

## 2. Find a skill

SkillsRegistry MCP: `search_skills` for "moodle dml placeholders sql injection
remediation php" → `get_skill` on `stellarcompiler-mysql-mcp`.
See `records/skills.json`.

## 3. Claim the work

Fresh `ticket-mcp` store: steward-signed project + issue (covers
`fp:lms-orders-find`, declared by `spec.md#R-LMS-01`), `claim_next`,
agent-alpha's signed claim, the skill note, `in_progress`.

## 4. Check the change

```sh
node check.mjs src/orders.php --out records/check-before.json   # exit 1: 1 fail
# ... apply the fix: get_records_sql("... ?", [$customer]) + empty guard ...
node check.mjs src/orders.php --out records/check-after.json    # exit 0: 0 fail, 1 pass
```

Exit codes mirror the engine's (0 clean, 1 findings, 2 usage). The lint is
demo-grade and says so in its header — it checks the one rule this demo is
about, nothing else.

## 5. Close on evidence

Linked change → `in_review` → release → `findings.seen` (gone) → lint evidence
(digest of `records/check-after.json`) → merged → evidence on the change → the
chain closes change and issue. 15 events; `records/sc-log.jsonl` holds them all.

## Replay

```sh
scripts/replay.sh 06-php-lms
```
