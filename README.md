# loop-demos

Worked end-to-end demos of the [Cognium Autonomous Loop](https://cognium.dev): one
change traveling through all four open-source steps — approve the spec
([Specifica](https://specifica.org)), find a skill
([SkillsRegistry](https://skillsregistry.net)), claim the work
([SharedContext](https://github.com/cogniumhq/sharedcontext)), check the change
([Cognium Engine](https://cognium.dev/cognium-engine/)) — and close on the check's
evidence.

Each demo is a small app with one real finding, fixed for real, with the records
to prove it. Nothing here is mocked except the apps under test.

| Demo | Stack | Requirement | Finding | Fix |
|---|---|---|---|---|
| [01-js-sqli](demos/01-js-sqli/) | Node + `pg` | R-SQL-01: bound parameters | CWE-89 critical | `$1` placeholder + 400 on missing input |
| [02-java-sqli](demos/02-java-sqli/) | Java + Spring | R-JAVA-01: bound parameters | CWE-89 critical | `PreparedStatement` + 400 on missing input |
| [03-js-cmdi](demos/03-js-cmdi/) | Node | R-CMD-01: no shell | CWE-78 critical | `execFile` argv + workspace containment |
| [04-java-erp](demos/04-java-erp/) | Java, iDempiere-style | R-ERP-01: bound parameters | CWE-89 critical | `PreparedStatement` + blank guard |
| [05-python-etl](demos/05-python-etl/) | Python, Databricks-style | R-DATA-01: bound parameters | CWE-89 critical | `%s` placeholder + presence guard |
| [06-php-lms](demos/06-php-lms/) | PHP, Moodle-style | R-LMS-01: DML placeholders | lint: concatenated DML | `?` placeholder + empty guard |
| [07-web-a11y](demos/07-web-a11y/) | HTML | R-A11Y-01: labelled controls | axe `label` violation | `<label for>` |
| [08-team-labloan](demos/08-team-labloan/) | Node + Express, team of 3 | 7 requirements, 8 edge cases | 15 spec ids, 8 tasks | 7 issues closed on CI evidence, gate clean |

Demos 01–05 are checked by Cognium Engine. Demos 06 and 07 show the loop
accepting any check as evidence: PHP has no engine analyser, so 06 carries its
own committed lint; 07 is checked by axe-core over jsdom. Demo 08 runs the loop
for a whole team: three students and their coding agents share one SharedContext
server and build an app from an approved spec, closing each task on CI evidence.

## Cognium Autonomous Loop Specathon

[`specathon/`](specathon/) is everything a college team needs to build the way the
loop works: a starter repository, the scripts colleges use to run team servers, and how to
report defects and contribute back to these projects. Students start with:

```sh
git clone https://github.com/cogniumhq/loop-demos
loop-demos/specathon/new-team.sh my-team-app
```

## Layout

Every demo has the same shape:

```
demos/01-js-sqli/
  README.md        # the walkthrough: each loop step with commands and expected output
  .specifica/      # the approved spec: principles, spec, design, tasks
  src/             # the app, fixed (HEAD); the vulnerable state is tag demo-01-before
  records/         # genuine artifacts of the runs below: scan, recheck, SARIF
                   # (engine demos) or check records (06, 07), the skill answer,
                   # and the signed SharedContext log (JSONL)
```

`scripts/` holds the replay helpers: `sc-loop.mjs` (the SharedContext leg),
`export-log.mjs` (dump a store to JSONL), and `replay.sh` (re-run a whole demo
fresh, with assertions).

## Prerequisites

- Node 20.19+
- `ticket-mcp`: `cargo build --release -p sharedcontext --bin ticket-mcp` in a
  [sharedcontext](https://github.com/cogniumhq/sharedcontext) checkout (needs Rust 1.90+)
- `cognium`: `npm install -g cognium@5` (demos 01–05 only)
- Network access for the SkillsRegistry step (reads only, no auth)
- Demo 08 and the Specathon starter: Node 22.5+, and for the team server
  `sharedcontext-service` and `sharedcontext-steward` (`cargo install --locked sharedcontext`)

The demos were produced with `cognium` 5.1.1, sharedcontext 0.2.0, `@specifica/format`
0.1.0, skillsregistry MCP 6.7.0, and (demo 07) axe-core 4.14.1 over jsdom 29.1.1.

## Replay a demo

From a clone of this repo (the replay reads the vulnerable sources from git tags):

```sh
cd scripts && npm ci && cd ..
scripts/replay.sh 01-js-sqli    # or 02-java-sqli, 03-js-cmdi, 08-team-labloan, all
```

The replay runs the loop in a temp directory and asserts each step: the spec
validates, a skill answers, the before-scan exits 1, the re-check reports the
finding gone with no new highs, the after-scan exits 0, and the SharedContext log
holds 15 events ending in `node.closed` with the re-check's digest.

## Notes

- The committed records are genuine artifacts, absolute paths and all: they show
  the machine that produced them. A replay reproduces their shape (verdicts,
  event counts, the digest linkage) rather than their bytes — scan reports carry
  timestamps.
- The SharedContext legs use that project's public throwaway fixture keys, as its
  own `--seed-demo` does. They are demo keys, never credentials.
- Each demo's log replays standalone:
  `ticket-mcp --data /tmp/sc --system-seed wg-fixture-system --load records/sc-log.jsonl`

## License

MIT — see [LICENSE](LICENSE). Maintained by Cognium.
