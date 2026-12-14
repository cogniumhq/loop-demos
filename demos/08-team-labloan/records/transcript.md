# Cognium Autonomous Loop Specathon, Track 1: one team, recorded

Recorded 2026-12-14 01:41 UTC. Node v22.23.5, cognium 5.2.0, git 2.43.0.

## 1. Organiser starts the team server

Run once per team by the organiser (Cognium or college IT). The two secret keys stay in `team-server/secrets`; students never see them.

Organiser · `.`

```console
$ specathon/organizer/team-server.sh labloan-team team-server 7411
server ready on 127.0.0.1:7411 (policy sha256:95634e779ed097cb57cda45717addd6e205c503154dde82b07a0894df56912c0)
project pj_01M9S3CDHSMG3A5WWGSX5852DZ
```


## 2. Each student makes two keys: one for themself, one for their coding agent

Students send only the printed public keys to the organiser. In the event each student does this on their own laptop.

Student (spec) · `labloan-team`

```console
$ node tools/sc.mjs keygen student-spec && node tools/sc.mjs keygen agent-spec
0b15043f6d00564cc667f38ec84a5b2d1ca1be3dc47364f86e7f708933994725
c51216589d3355fb02b274d38dea5240f45f329eda06d8a63f4f02496484d53c
```

Student (build) · `labloan-team`

```console
$ node tools/sc.mjs keygen student-build && node tools/sc.mjs keygen agent-build
90eec740a97e2889301b8dbab6ea6b02e29548ae25f4289ef8ce17bb48816f29
848b74a8251bda3c7da22ca6d6647c51e10248f3912dcea40e13b17b82b4be26
```

Student (gate) · `labloan-team`

```console
$ node tools/sc.mjs keygen student-gate && node tools/sc.mjs keygen agent-gate
27140d4e7acdf0e36c5cbf0ddec41215b49645ee4a063023c0538449c45d86c9
c3710475aa5563ccd31e6a617951f3ae97b57108427b68056822e68109b474aa
```

Organiser · `.`

```console
$ specathon/organizer/register-team.sh team-server 7411 \
    person:student-spec:<public key> agent:agent-spec:<public key>:student-spec \
    person:student-build:… agent:agent-build:…:student-build person:student-gate:… agent:agent-gate:…:student-gate
registry: 8 actors
registered at seq 2
```


## 3. Spec owner writes the spec and turns its tasks into team issues

Spec owner · `labloan-team`

```console
$ git init -q -b main && git add -A && git -c user.name=student-spec -c user.email=student-spec@team.local commit -q -m "Spec: LabLoan MVP (7 requirements, 8 edge cases)" && git log -1 --format='%h %an %s'
f3ac5c0 student-spec Spec: LabLoan MVP (7 requirements, 8 edge cases)
```

Spec owner · `labloan-team`

```console
$ npm run -s trace | tail -3
  edge-008  edge  -         0/0  no   A time typed in a form without a time zone → read as the lab

TRACE SCORE: 0/15 = 0%
```

Spec owner · `labloan-team`

```console
$ node tools/sc.mjs import .specifica/mvp/tasks.md --as student-spec | tee tasks.tsv
T1	tk_01M9S3CG5XXXY15JYXGZYFRF2P	issue, covers acc:req-001 acc:edge-003 acc:edge-004
T2	tk_01M9S3CG80APG4F4YP7BTT4EF5	issue, covers acc:req-002 acc:edge-001 acc:edge-002
T3	tk_01M9S3CG8JM53R2BYQZJBF1R88	issue, covers acc:req-003
T4	tk_01M9S3CG90ZPAATWH0NT979HMP	issue, covers acc:req-004 acc:req-006 acc:edge-006 acc:edge-007
T5	tk_01M9S3CG9G67HNVAMS59NJPC4Q	issue, covers acc:req-005 acc:req-007
T6	tk_01M9S3CG9TZHD8TXNR2GVVC7ZF	issue, covers acc:edge-005
T7	tk_01M9S3CGA23M268XQR6EYPSJP7	issue, covers acc:edge-008
T8	tk_01M9S3CGAD3P4EDTZZXSM4EHBS	task (no spec id: a person marks it done)
```

Seven tasks name spec ids, so they become issues that close only on CI evidence. T8 names none, so it is a plain task a person marks done.


## 4. Round 1: agents claim, build and push

The agents ask for work at the same moment. The server reserves a different issue for each.

Builders · `labloan-team`

```console
$ node tools/sc.mjs claim-next --as agent-spec & node tools/sc.mjs claim-next --as agent-build & node tools/sc.mjs claim-next --as agent-gate & wait
tk_01M9S3CG5XXXY15JYXGZYFRF2P	T1 Items: data model, add, list and delete rules (req-001, edge-003, edge-004)	agent-build
tk_01M9S3CG80APG4F4YP7BTT4EF5	T2 Bookings: overlap and length rules (req-002, edge-001, edge-002)	agent-spec
tk_01M9S3CG8JM53R2BYQZJBF1R88	T3 Availability search for a slot (req-003)	agent-gate
```

Fair play: one agent tries to take a task another agent already holds.

Builder (gate) · `labloan-team`

```console
$ node tools/sc.mjs claim tk_01M9S3CG5XXXY15JYXGZYFRF2P --as agent-gate
claim refused: already_claimed {"claim":"0a094a48877b891d5e1a5c978ab61ce296a77967c7099db8cd4394c259e01181","holder":"848b74a8251bda3c7da22ca6d6647c51e10248f3912dcea40e13b17b82b4be26","lease_until":1797214288}
```

Closing before CI has proven anything is refused too.

Builder (spec) · `labloan-team`

```console
$ node tools/sc.mjs close tk_01M9S3CG5XXXY15JYXGZYFRF2P --run ci-0
close refused: no_findings_seen_for_run
```

Agent (spec) · `labloan-team`

```console
$ git add -A && git -c user.name=agent-spec -c user.email=agent-spec@team.local commit -q -m "T2: Bookings: overlap and length rules" && git log -1 --format='%h %an %s'
0acb1ff agent-spec T2: Bookings: overlap and length rules
```

Agent (spec) · `labloan-team`

```console
$ node tools/sc.mjs note tk_01M9S3CG80APG4F4YP7BTT4EF5 'Built T2 in commit 0acb1ff, with tests named by its spec ids' --as agent-spec
noted seq 14
```

Agent (build) · `labloan-team`

```console
$ git add -A && git -c user.name=agent-build -c user.email=agent-build@team.local commit -q -m "T1: Items: data model, add, list and delete rules" && git log -1 --format='%h %an %s'
732e80a agent-build T1: Items: data model, add, list and delete rules
```

Agent (build) · `labloan-team`

```console
$ node tools/sc.mjs note tk_01M9S3CG5XXXY15JYXGZYFRF2P 'Built T1 in commit 732e80a, with tests named by its spec ids' --as agent-build
noted seq 15
```

Agent (gate) · `labloan-team`

```console
$ git add -A && git -c user.name=agent-gate -c user.email=agent-gate@team.local commit -q -m "T3: Availability search for a slot" && git log -1 --format='%h %an %s'
a1d4d87 agent-gate T3: Availability search for a slot
```

Agent (gate) · `labloan-team`

```console
$ node tools/sc.mjs note tk_01M9S3CG8JM53R2BYQZJBF1R88 'Built T3 in commit a1d4d87, with tests named by its spec ids' --as agent-gate
noted seq 16
```

CI · `labloan-team`

```console
$ npm test 2>&1 | grep -E '^# (tests|pass|fail)' && npm run -s trace | tail -1
# tests 10
# pass 10
# fail 0
TRACE SCORE: 7/15 = 47%
```

CI bridge (organiser) · `labloan-team`

```console
$ SC_KEYS=../team-server/secrets node tools/sc.mjs evidence --trace trace.json --run ci-1 --sha a1d4d87 --as system
tk_01M9S3CG5XXXY15JYXGZYFRF2P	T1 Items: data model, add, list and delete rules (	evidence: 3/3 pass
tk_01M9S3CG80APG4F4YP7BTT4EF5	T2 Bookings: overlap and length rules (req-002, ed	evidence: 3/3 pass
tk_01M9S3CG8JM53R2BYQZJBF1R88	T3 Availability search for a slot (req-003)	evidence: 1/1 pass
tk_01M9S3CG90ZPAATWH0NT979HMP	T4 Pick up, return, cancel with PIN and owner rule	still failing: acc:req-004 acc:req-006 acc:edge-006 acc:edge-007
tk_01M9S3CG9G67HNVAMS59NJPC4Q	T5 Home page overdue list and item history (req-00	still failing: acc:req-005 acc:req-007
tk_01M9S3CG9TZHD8TXNR2GVVC7ZF	T6 Escape all output (edge-005)	still failing: acc:edge-005
tk_01M9S3CGA23M268XQR6EYPSJP7	T7 Read form times in the lab time zone (edge-008)	still failing: acc:edge-008
ids not yet traced: acc:req-004 acc:req-005 acc:req-006 acc:req-007 acc:edge-005 acc:edge-006 acc:edge-007 acc:edge-008
```

Team · `labloan-team`

```console
$ node tools/sc.mjs board --names student-spec,student-build,student-gate,agent-spec,agent-build,agent-gate
done        -         T1 Items: data model, add, list and delete rules (req-001, edge-003, edge-004)
done        -         T2 Bookings: overlap and length rules (req-002, edge-001, edge-002)
done        -         T3 Availability search for a slot (req-003)
ready       -         T4 Pick up, return, cancel with PIN and owner rules (req-004, req-006, edge-006, edge-007)
ready       -         T5 Home page overdue list and item history (req-005, req-007)
ready       -         T6 Escape all output (edge-005)
ready       -         T7 Read form times in the lab time zone (edge-008)
```


## 5. Round 2: agents claim, build and push

The agents ask for work at the same moment. The server reserves a different issue for each.

Builders · `labloan-team`

```console
$ node tools/sc.mjs claim-next --as agent-spec & node tools/sc.mjs claim-next --as agent-build & node tools/sc.mjs claim-next --as agent-gate & wait
tk_01M9S3CG90ZPAATWH0NT979HMP	T4 Pick up, return, cancel with PIN and owner rules (req-004, req-006, edge-006, edge-007)	agent-spec
tk_01M9S3CG9TZHD8TXNR2GVVC7ZF	T6 Escape all output (edge-005)	agent-build
tk_01M9S3CG9G67HNVAMS59NJPC4Q	T5 Home page overdue list and item history (req-005, req-007)	agent-gate
```

Agent (spec) · `labloan-team`

```console
$ git add -A && git -c user.name=agent-spec -c user.email=agent-spec@team.local commit -q -m "T4: Pick up, return, cancel with PIN and owner rules" && git log -1 --format='%h %an %s'
797c4c0 agent-spec T4: Pick up, return, cancel with PIN and owner rules
```

Agent (spec) · `labloan-team`

```console
$ node tools/sc.mjs note tk_01M9S3CG90ZPAATWH0NT979HMP 'Built T4 in commit 797c4c0, with tests named by its spec ids' --as agent-spec
noted seq 33
```

Agent (build) · `labloan-team`

```console
$ git add -A && git -c user.name=agent-build -c user.email=agent-build@team.local commit -q -m "T6: Escape all output" && git log -1 --format='%h %an %s'
bee0147 agent-build T6: Escape all output
```

Agent (build) · `labloan-team`

```console
$ node tools/sc.mjs note tk_01M9S3CG9TZHD8TXNR2GVVC7ZF 'Built T6 in commit bee0147, with tests named by its spec ids' --as agent-build
noted seq 34
```

Agent (gate) · `labloan-team`

```console
$ git add -A && git -c user.name=agent-gate -c user.email=agent-gate@team.local commit -q -m "T5: Home page overdue list and item history" && git log -1 --format='%h %an %s'
3b7ed6a agent-gate T5: Home page overdue list and item history
```

Agent (gate) · `labloan-team`

```console
$ node tools/sc.mjs note tk_01M9S3CG9G67HNVAMS59NJPC4Q 'Built T5 in commit 3b7ed6a, with tests named by its spec ids' --as agent-gate
noted seq 35
```

CI · `labloan-team`

```console
$ npm test 2>&1 | grep -E '^# (tests|pass|fail)' && npm run -s trace | tail -1
# tests 21
# pass 21
# fail 0
TRACE SCORE: 14/15 = 93%
```

CI bridge (organiser) · `labloan-team`

```console
$ SC_KEYS=../team-server/secrets node tools/sc.mjs evidence --trace trace.json --run ci-2 --sha 3b7ed6a --as system
tk_01M9S3CG90ZPAATWH0NT979HMP	T4 Pick up, return, cancel with PIN and owner rule	evidence: 4/4 pass
tk_01M9S3CG9G67HNVAMS59NJPC4Q	T5 Home page overdue list and item history (req-00	evidence: 2/2 pass
tk_01M9S3CG9TZHD8TXNR2GVVC7ZF	T6 Escape all output (edge-005)	evidence: 1/1 pass
tk_01M9S3CGA23M268XQR6EYPSJP7	T7 Read form times in the lab time zone (edge-008)	still failing: acc:edge-008
3 issue(s) already done
ids not yet traced: acc:edge-008
```

Team · `labloan-team`

```console
$ node tools/sc.mjs board --names student-spec,student-build,student-gate,agent-spec,agent-build,agent-gate
done        -         T1 Items: data model, add, list and delete rules (req-001, edge-003, edge-004)
done        -         T2 Bookings: overlap and length rules (req-002, edge-001, edge-002)
done        -         T3 Availability search for a slot (req-003)
done        -         T4 Pick up, return, cancel with PIN and owner rules (req-004, req-006, edge-006, edge-007)
done        -         T5 Home page overdue list and item history (req-005, req-007)
done        -         T6 Escape all output (edge-005)
ready       -         T7 Read form times in the lab time zone (edge-008)
```


## 6. Round 3: agents claim, build and push

The agents ask for work at the same moment. The server reserves a different issue for each.

Builders · `labloan-team`

```console
$ node tools/sc.mjs claim-next --as agent-spec & wait
tk_01M9S3CGA23M268XQR6EYPSJP7	T7 Read form times in the lab time zone (edge-008)	agent-spec
```

Agent (spec) · `labloan-team`

```console
$ git add -A && git -c user.name=agent-spec -c user.email=agent-spec@team.local commit -q -m "T7: Read form times in the lab time zone" && git log -1 --format='%h %an %s'
7df4574 agent-spec T7: Read form times in the lab time zone
```

Agent (spec) · `labloan-team`

```console
$ node tools/sc.mjs note tk_01M9S3CGA23M268XQR6EYPSJP7 'Built T7 in commit 7df4574, with tests named by its spec ids' --as agent-spec
noted seq 47
```

CI · `labloan-team`

```console
$ npm test 2>&1 | grep -E '^# (tests|pass|fail)' && npm run -s trace | tail -1
# tests 23
# pass 23
# fail 0
TRACE SCORE: 15/15 = 100%
```

CI bridge (organiser) · `labloan-team`

```console
$ SC_KEYS=../team-server/secrets node tools/sc.mjs evidence --trace trace.json --run ci-3 --sha 7df4574 --as system
tk_01M9S3CGA23M268XQR6EYPSJP7	T7 Read form times in the lab time zone (edge-008)	evidence: 1/1 pass
6 issue(s) already done
```

Team · `labloan-team`

```console
$ node tools/sc.mjs board --names student-spec,student-build,student-gate,agent-spec,agent-build,agent-gate
done        -         T1 Items: data model, add, list and delete rules (req-001, edge-003, edge-004)
done        -         T2 Bookings: overlap and length rules (req-002, edge-001, edge-002)
done        -         T3 Availability search for a slot (req-003)
done        -         T4 Pick up, return, cancel with PIN and owner rules (req-004, req-006, edge-006, edge-007)
done        -         T5 Home page overdue list and item history (req-005, req-007)
done        -         T6 Escape all output (edge-005)
done        -         T7 Read form times in the lab time zone (edge-008)
```


## 7. Gate owner runs the Cognium gate and closes the CI task

Gate owner · `labloan-team`

```console
$ git add -A && git -c user.name=student-gate -c user.email=student-gate@team.local commit -q -m "T8: CI workflow and scan config (one justified suppression)" && git log -1 --format='%h %an %s'
7eda6a2 student-gate T8: CI workflow and scan config (one justified suppression)
```

Gate owner · `labloan-team`

```console
$ cognium scan . --severity high 2>&1 | tail -3
Loaded config: cognium.config.json
✔ Scanned 4 file(s)
Suppressed 3 finding(s) via config
```

Gate owner · `labloan-team`

```console
$ node tools/sc.mjs done tk_01M9S3CGAD3P4EDTZZXSM4EHBS --run ci-3 --as student-gate
tk_01M9S3CGAD3P4EDTZZXSM4EHBS	done
```


## 8. Another team smoke-tests three random spec ids

Peer team · `labloan-team`

```console
$ curl -s -o /dev/null -w 'req-001 add item -> %{http_code}\n' -d 'name=Oscilloscope&category=Electronics&asset_tag=EL-001&pin=smoke-pin' localhost:3456/items
req-001 add item -> 303
```

Peer team · `labloan-team`

```console
$ curl -s -o /dev/null -d 'item_id=1&student_id=S1&start=2026-12-20T10:00&end=2026-12-20T12:00' localhost:3456/bookings; curl -s -o /dev/null -w 'edge-001 overlapping booking -> %{http_code}\n' -d 'item_id=1&student_id=S2&start=2026-12-20T11:00&end=2026-12-20T13:00' localhost:3456/bookings
edge-001 overlapping booking -> 409
```

Peer team · `labloan-team`

```console
$ curl -s 'localhost:3456/availability?start=2026-12-20T11:00&end=2026-12-20T11:30' | grep -o 'Booked until[^<]*'
Booked until 20 Dec 2026, 12:00
```


## 9. Work log and evidence file

Team · `labloan-team`

```console
$ node tools/sc.mjs worklog --members student-spec:agent-spec,student-build:agent-build,student-gate:agent-gate | tee worklog.json
{
  "members": {
    "student-spec": {
      "claims": 3,
      "notes": 3,
      "closedOnEvidence": 3,
      "tasksDone": 0
    },
    "student-build": {
      "claims": 2,
      "notes": 2,
      "closedOnEvidence": 2,
      "tasksDone": 0
    },
    "student-gate": {
      "claims": 2,
      "notes": 2,
      "closedOnEvidence": 2,
      "tasksDone": 1
    }
  },
  "studentsWhoClosedOnEvidence": 3
}
```

Team · `labloan-team`

```console
$ TEAM='Sample team' APP=LabLoan npm run -s evidence -- --smoke pass | tee evidence.json
{
  "schema": "cognium-specathon-track1-evidence@0.1",
  "team": "Sample team",
  "app": "LabLoan",
  "commit": "7eda6a2",
  "firstCommit": "2026-12-14T01:41:27+00:00",
  "lastCommit": "2026-12-14T01:41:41+00:00",
  "evidence": {
    "tracePercent": 100,
    "traced": 15,
    "checks": 15,
    "requirements": 7,
    "edgeCases": 8,
    "highFindingsLeft": 0,
    "suppressionRules": 1,
    "suppressions": 3,
    "unjustifiedSuppressions": 0,
    "smoke": "pass"
  }
}
```


## 10. Show your work: README showcase and LinkedIn drafts

The team fills team.json once: names, roles, LinkedIn links, the repository address, and links to any issues or pull requests each student sent to the open-source repositories. The names here are placeholders.

Team · `labloan-team`

```console
$ npm run -s showcase
wrote SHOWCASE.md and 3 LinkedIn drafts in linkedin/ (student-spec, student-build, student-gate)
```

Team · `labloan-team`

```console
$ cat linkedin/student-build.md
We built LabLoan spec-first at the Cognium Autonomous Loop Specathon. A booking app for a college lab's shared equipment (oscilloscopes, Arduino kits, cameras): students book an item for a time slot, lab assistants hand it out and take it back.

I was the builder on a team of 3 with Student A and Student C. My coding agent and I claimed work from our team's SharedContext server, and the 2 tasks we claimed closed only after CI proved every spec id they named.

What the evidence says:
- 7 requirements and 8 edge cases, 15 of 15 traced to passing tests named after them
- Cognium security gate: clean
- Peer smoke test by another team: pass

What I learned: <one sentence in your own words, e.g. the bug a test caught, or a spec change you had to make>.

Code, spec and how to run it: https://github.com/<your-org>/labloan
Built on the open-source Cognium Autonomous Loop: https://github.com/cogniumhq

#CogniumAutonomousLoop #CogniumSpecathon #SpecFirst #OpenSource
```


Whole run: 0m 25s on this machine.
