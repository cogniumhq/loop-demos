# Demo 07 — signup label, axe-core evidence

A newsletter signup's email input has no label (R-A11Y-01). The check is
axe-core's `label` rule over jsdom, committed as `check.mjs` — a real
accessibility checker as the loop's evidence, instead of the engine.

## 1. Approve the spec

`.specifica/signup-labels/`: R-A11Y-01 (programmatically associated `<label>`),
R-A11Y-02 (label names the input), design, tasks. Validates clean with
`@specifica/format`.

## 2. Find a skill

SkillsRegistry MCP: `search_skills` for "accessible form labels wcag
remediation" → `get_skill` on `ronantakizawa-axe-accessibility`.
See `records/skills.json`.

## 3. Claim the work

Fresh `ticket-mcp` store: steward-signed project + issue (covers
`fp:signup-label-find`, declared by `spec.md#R-A11Y-01`), `claim_next`,
agent-alpha's signed claim, the skill note, `in_progress`.

## 4. Check the change

```sh
npm ci                                             # axe-core + jsdom, pinned in package.json
node check.mjs src/signup.html --out records/check-before.json   # exit 1: 1 violation
# ... apply the fix: <label for="email">Email address</label> ...
node check.mjs src/signup.html --out records/check-after.json    # exit 0: 0 violations, 1 pass
```

Notes: one invocation checks one file (axe binds globals); jsdom prints a
harmless canvas warning on stderr. Placeholder text alone does not satisfy the
rule — that edge case is in the spec.

## 5. Close on evidence

Linked change → `in_review` → release → `findings.seen` (gone) → axe evidence
(digest of `records/check-after.json`) → merged → evidence on the change → the
chain closes change and issue. 15 events; `records/sc-log.jsonl` holds them all.

## Replay

```sh
scripts/replay.sh 07-web-a11y
```
