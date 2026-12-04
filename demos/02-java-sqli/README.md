# Demo 02 — Spring SQL injection, PreparedStatement

The [cognium.dev](https://cognium.dev) worked example as a runnable loop: a Spring
orders controller interpolates `@RequestParam customer` into SQL (R-JAVA-01).

## 1. Approve the spec

`.specifica/orders-sql-bound-params/`: R-JAVA-01 (bound parameter via
`PreparedStatement`), R-JAVA-02 (400 on missing input), the design decisions, and
the task list. Validates clean with `@specifica/format`.

## 2. Find a skill

SkillsRegistry MCP: `search_skills` for "java preparedstatement sql injection
spring remediation" → `get_skill` on `brandonwise-sql-injection-testing`.
See `records/skills.json`.

## 3. Claim the work

Fresh `ticket-mcp` store: steward-signed project + issue (covers
`fp:java-orders-find`, declared by `spec.md#R-JAVA-01`), `claim_next` reservation,
agent-alpha's signed claim, the skill note, `in_progress`.

## 4. Check the change

```sh
cognium scan ./src --severity high            # exit 1: sql_injection critical (CWE-89)
cognium recheck . --changed src/OrderController.java -o records/before.json
# ... apply the fix: PreparedStatement + blank check → 400 ...
cognium recheck . --changed src/OrderController.java --baseline records/before.json -o records/after.json
# → gone:1 (sanitized-by), stillPresent:1, newHigh:0, noNewHigh: pass
cognium scan ./src --severity high            # exit 0
```

The `stillPresent:1` is `missing-x-frame-options` (medium) — pre-existing,
untouched by this change, and out of this demo's scope. The re-check tells fixed
apart from merely present, which is the point of the verdicts.

## 5. Close on evidence

Linked change → `in_review` → release → `findings.seen` (gone) → engine evidence
(digest of `records/after.json`) → merged → evidence on the change → the chain
closes change and issue. 15 events; `records/sc-log.jsonl` holds them all.

## Replay

```sh
scripts/replay.sh 02-java-sqli
```
