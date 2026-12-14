# Demo 08 — a team of three, LabLoan, closed on CI evidence

Demos 01 to 07 carry one change through the loop. This one carries a whole app built
by a team: three students, each with a coding agent, share one SharedContext server
and build LabLoan, a booking app for a college lab's shared equipment, from an
approved spec of 7 requirements, 8 edge cases and 8 tasks. It is the worked example
for the [Cognium Autonomous Loop Specathon](../../specathon/).

The build step replays the pilot's code and tests, one commit per claimed task, so
the run repeats; in the Specathon each student's coding agent writes that code.

## 1. Approve the spec

`.specifica/mvp/` holds `spec.md` (req-001 to req-007, edge-001 to edge-008),
`design.md` and `tasks.md`. Every task names the ids it delivers, which is what lets
an issue close on evidence:

```
- [ ] T2 Bookings: overlap and length rules (req-002, edge-001, edge-002)
- [ ] T8 CI: tests, trace and the Cognium gate          # no id: a person marks it done
```

The spec owner commits the spec, runs `npm run trace` (`TRACE SCORE: 0/15 = 0%`) and
imports the tasks: 7 issues, each covering its ids (`acc:req-002` …), and 1 plain task.

## 2. Find a skill

Not replayed here: in the Specathon each agent searches the SkillsRegistry MCP server
for the task in hand, as in demos 01 to 07, and the team lists the skills it used in
`team.json`.

## 3. Claim the work

Three agents ask at the same moment and each gets a different issue:

```
$ node tools/sc.mjs claim-next --as agent-spec & … --as agent-build & … --as agent-gate & wait
tk_…FRF2P  T1 Items: data model, add, list and delete rules (req-001, edge-003, edge-004)  agent-build
tk_…T4EF5  T2 Bookings: overlap and length rules (req-002, edge-001, edge-002)             agent-spec
tk_…1R88   T3 Availability search for a slot (req-003)                                     agent-gate
```

The server refuses the shortcuts: taking an issue another agent holds
(`already_claimed`, naming the holder) and closing before CI has run
(`no_findings_seen_for_run`).

## 4. Check the change

Each agent commits once per task, with tests named by spec id, and notes the commit
on its issue. CI runs `npm test` and `npm run trace`; the organiser's CI bridge, which
holds the server's system key, posts the run as evidence:

```
round 1   TRACE SCORE: 7/15 = 47%     T1, T2, T3 closed
round 2   TRACE SCORE: 14/15 = 93%    T4, T5, T6 closed; T7 still failing on edge-008
round 3   TRACE SCORE: 15/15 = 100%   T7 closed
```

The gate owner adds the CI workflow and the scan config, then runs the gate:
`cognium scan . --severity high` is clean, with 3 findings waived by one suppression
whose reason names the test that proves it safe.

## 5. Close on evidence

Seven issues closed on CI evidence and the CI task was marked done by its owner;
nobody closed an issue by hand. A peer smoke test on the running app checks three
random ids: req-001 (303), edge-001 (409) and edge-008 (`Booked until 20 Dec 2026,
12:00`, the time as typed). The work log shows all 3 students closing tasks on
evidence. The signed log holds 51 events: `records/sc-log.jsonl`.

## 6. Show your work

`npm run -s showcase` turns the team's evidence into `SHOWCASE.md` (the top of the
team's README) and one LinkedIn draft per student. See `records/SHOWCASE.md` and
`records/linkedin/`.

## Records

| File | What it is |
| --- | --- |
| `records/transcript.md` | Every command of the run and its output |
| `records/sc-log.jsonl` | The team server's signed event log |
| `records/tasks.tsv` | Task to issue, with the ids each covers |
| `records/trace.json`, `records/evidence.json`, `records/worklog.json` | The trace, the evidence file and the work log |
| `records/SHOWCASE.md`, `records/linkedin/` | What the team publishes |

The issue ids, keys and commit hashes change on every run; the shape does not.

## Replay

Needs Node 22.5+, `cognium@5` and `sharedcontext-service` with
`sharedcontext-steward` (`cargo install --locked sharedcontext`).

```sh
scripts/replay.sh 08-team-labloan        # or: specathon/run-team-sample.sh /tmp/team-sample
```
