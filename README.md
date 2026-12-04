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

## Layout

Every demo has the same shape:

```
demos/01-js-sqli/
  README.md        # the walkthrough: each loop step with commands and expected output
  .specifica/      # the approved spec: principles, spec, design, tasks
  src/             # the app, fixed (HEAD); the vulnerable state is tag demos/01-before
  records/         # genuine artifacts of the runs below: scan, recheck, SARIF,
                   # the skill answer, and the signed SharedContext log (JSONL)
```

`scripts/` holds the replay helpers: `sc-loop.mjs` (the SharedContext leg),
`export-log.mjs` (dump a store to JSONL), and `replay.sh` (re-run a whole demo
fresh, with assertions).

## Prerequisites

- Node 20.19+
- `ticket-mcp`: `cargo build --release -p sharedcontext --bin ticket-mcp` in a
  [sharedcontext](https://github.com/cogniumhq/sharedcontext) checkout (needs Rust 1.90+)
- `cognium`: `npm install -g cognium@5`
- Network access for the SkillsRegistry step (reads only, no auth)

The demos were produced with `cognium` 5.1.1, sharedcontext 0.2.0, `@specifica/format`
0.1.0, and skillsregistry MCP 6.7.0.

## Replay a demo

From a clone of this repo (the replay reads the vulnerable sources from git tags):

```sh
cd scripts && npm ci && cd ..
scripts/replay.sh 01-js-sqli    # or 02-java-sqli, 03-js-cmdi, all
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
