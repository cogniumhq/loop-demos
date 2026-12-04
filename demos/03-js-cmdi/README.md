# Demo 03 — Node command injection, argument vector

A file-conversion handler interpolates `req.query.file` into a shell string
(R-CMD-01). Same loop, second weakness class (CWE-78).

## 1. Approve the spec

`.specifica/convert-no-shell/`: R-CMD-01 (the file reaches the converter as an
argument-vector entry, never through shell interpolation), R-CMD-02 (paths
escaping the workspace are refused with 400), design (`execFile` +
resolve-then-contain), tasks. Validates clean with `@specifica/format`.

## 2. Find a skill

SkillsRegistry MCP: `search_skills` for "command injection execFile argument
vector nodejs remediation" → `get_skill` on
`alpha-park-genpark-agent-bash-command-sandbox-guard-skill`.
See `records/skills.json`.

## 3. Claim the work

Fresh `ticket-mcp` store: steward-signed project + issue (covers
`fp:convert-cmdi-find`, declared by `spec.md#R-CMD-01`), `claim_next`,
agent-alpha's signed claim, the skill note, `in_progress`.

## 4. Check the change

```sh
cognium scan ./src --severity high            # exit 1: command_injection critical (CWE-78)
cognium recheck . --changed src/convert.js -o records/before.json
# ... apply the fix: execFile('convert', [resolved, 'out.png']) + 400 guard ...
cognium recheck . --changed src/convert.js --baseline records/before.json -o records/after.json
# → gone:1 (sanitized-by), stillPresent:0, newHigh:0, noNewHigh: pass
cognium scan ./src --severity high            # exit 0
```

## 5. Close on evidence

Linked change → `in_review` → release → `findings.seen` (gone) → engine evidence
(digest of `records/after.json`) → merged → evidence on the change → the chain
closes change and issue. 15 events; `records/sc-log.jsonl` holds them all.

## Replay

```sh
scripts/replay.sh 03-js-cmdi
```
