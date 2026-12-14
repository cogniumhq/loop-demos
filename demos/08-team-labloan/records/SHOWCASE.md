# LabLoan

A booking app for a college lab's shared equipment (oscilloscopes, Arduino kits, cameras): students book an item for a time slot, lab assistants hand it out and take it back.

![built with](https://img.shields.io/badge/built%20with-Cognium%20Autonomous%20Loop-4d94ff) ![spec trace](https://img.shields.io/badge/spec%20trace-15%2F15-4d94ff) ![cognium gate](https://img.shields.io/badge/cognium%20gate-clean-4d94ff) ![peer smoke test](https://img.shields.io/badge/peer%20smoke%20test-pass-4d94ff)

Built spec-first by Sample team (Local sample) at the Cognium Autonomous Loop Specathon, Track 1. The spec came first; each student's coding agent claimed tasks from the team's SharedContext server, and a task closed only when CI showed a passing test for every spec id it named.

## What it does

- **req-001** A lab assistant adds an item with a name, a category and an asset tag.
- **req-002** A student books an item for a start and end time, giving their student ID.
- **req-003** A student sees which items are free for a chosen start and end time.
- **req-004** A lab assistant marks a booking as picked up, and later as returned.
- **req-005** The home page lists overdue bookings: picked up and not returned after their end time.
- **req-006** A student cancels their own booking before it starts.
- **req-007** An item's page shows its booking history, newest first, with who changed what and when.

Edge cases it handles: 8, listed in [the spec](.specifica/mvp/spec.md).

## Evidence

| Check | Result | Where |
| --- | --- | --- |
| Spec trace | 15 of 15 ids have a passing test named after them | `npm run trace` |
| Cognium gate | clean; 3 finding(s) waived, each with a written reason | `cognium scan . --severity high`, [cognium.config.json](cognium.config.json) |
| Peer smoke test | pass | another team checked three random ids |

## Team

| Student | Role | Tasks closed on CI evidence | Commits (with their agent) |
| --- | --- | --- | --- |
| Student A | Spec owner | 3 | 4 |
| Student B | Builder | 2 | 2 |
| Student C | Gate owner | 2 | 3 |

## Run it

```bash
npm ci
npm test          # every test name starts with the spec id it checks
npm start         # then open http://localhost:3000
```

## Built with the Cognium Autonomous Loop

The four open-source steps of the [Cognium Autonomous Loop](https://cognium.dev), as this team used them:

- **Approve the spec:** [Specifica](https://specifica.org), `.specifica/` in this repository
- **Find a skill:** [SkillsRegistry](https://skillsregistry.net), not used by this team
- **Claim the work:** [SharedContext](https://github.com/cogniumhq/sharedcontext), the team's signed task log
- **Check the change:** [Cognium Engine](https://cognium.dev/cognium-engine/), the security gate in CI

Started from [cogniumhq/loop-demos](https://github.com/cogniumhq/loop-demos). Source: https://github.com/<your-org>/labloan
