# Cognium Autonomous Loop Specathon

![Cognium Autonomous Loop · Specathon](brand/cognium-autonomous-loop-specathon.png)

A Specathon is a build event where the spec comes first and every task closes
on evidence. Teams of 3 to 4 students build one small, real app the way the
[Cognium Autonomous Loop](https://cognium.dev) works: approve the spec
([Specifica](https://specifica.org)), find a skill
([SkillsRegistry](https://skillsregistry.net)), claim the work
([SharedContext](https://github.com/cogniumhq/sharedcontext)) and check the change
([Cognium Engine](https://cognium.dev/cognium-engine/)). CI decides: a task closes
when it shows a passing test for every spec id the task names.

Demos 01 to 07 show one change travelling through the loop. This folder is for
teams: the starter every team copies, the scripts colleges use to run team servers, and a recorded run of
a whole team ([demo 08](../demos/08-team-labloan/)).

## Students: start your team repository

You need Node 22.5 or newer, git, a GitHub account and a coding agent that can read
files and run commands. Nothing needs an account with Cognium.

```sh
git clone https://github.com/cogniumhq/loop-demos
loop-demos/specathon/new-team.sh my-team-app     # copies specathon/starter, git init, npm install
cd my-team-app

npm i -g cognium@5 && cognium doctor             # the Cognium Engine; every line should say ok
node tools/sc.mjs keygen student-build           # your key; use your role name
node tools/sc.mjs keygen agent-build             # your coding agent's key
```

Send both printed public keys to your college's organiser. The secret halves stay in
`keys/`, which git ignores. Your college gives you the team server address:
`export SC_URL=<address>`.

| Step | Who | Command |
| --- | --- | --- |
| Approve the spec | Spec owner | Write it at [playground.specifica.org](https://playground.specifica.org), export `.specifica/`, then `npm run trace` |
| Turn tasks into issues | Spec owner | `node tools/sc.mjs import .specifica/mvp/tasks.md --as student-spec` |
| Find a skill | Each builder's agent | Search the SkillsRegistry MCP server, `https://api.skillsregistry.net/mcp` (reads need no account) |
| Claim the work | Each builder | `node tools/sc.mjs claim-next --as agent-build` |
| Build and note | Each builder | One commit per task, tests named by spec id, then `node tools/sc.mjs note <issue> '<commit>' --as agent-build` |
| Check the change | CI, gate owner | `npm test`, `npm run trace` (must reach 100%), `cognium scan . --severity high` |
| Show your work | Everyone | Fill `team.json`, then `npm run -s showcase` writes `SHOWCASE.md` and a LinkedIn draft per student |
| Submit | Everyone | Make the repository public, add the topic: `gh repo edit --add-topic cognium-specathon`, then `git tag specathon-submission && git push --tags` and send the link to your college |

Every team builds in its own repository. The `cognium-specathon` topic lists them all
together at [github.com/topics/cognium-specathon](https://github.com/topics/cognium-specathon);
your college judges the submissions.

Give `SKILL.md` to your coding agent first: it explains the Specifica format and the
rule that a requirement is done only when its test passes. Your college hands out
the full student guide.

## What is in here

| Path | For | What it holds |
| --- | --- | --- |
| `new-team.sh` | Students | Makes a team repository from `starter/` |
| `starter/` | Each team | `SKILL.md` for coding agents, `.specifica/` templates, `tools/sc.mjs` (team server client, Node only), `scripts/trace.mjs` (spec trace), `scripts/evidence.mjs` (evidence file), `scripts/showcase.mjs` (README showcase and LinkedIn drafts), CI workflow, Cognium config |
| `organizer/` | College IT | `team-server.sh` starts one team's SharedContext server; `register-team.sh` registers the students' and agents' public keys; `mcp-http.mjs` calls one server tool for debugging |
| `run-team-sample.sh` | Anyone | Plays a whole team on one machine and writes `transcript.md` |
| `issue-template/specathon.yml` | Maintainers | The "Specathon report" issue form (see below) |
| `brand/` | Colleges | The Cognium lockup and the Specathon banner |

## Colleges: one team server per team

Each college runs its own team servers, one SharedContext server per team, on a
campus machine; Cognium does not host them. That machine needs `sharedcontext-service` and
`sharedcontext-steward` (`cargo install --locked sharedcontext`), curl, openssl and
python3.

```sh
specathon/organizer/team-server.sh <team> <dir> [port]        # starts the server, signs project.created
specathon/organizer/register-team.sh <dir> <port> \
  person:student-spec:<public key> agent:agent-spec:<public key>:student-spec ...
```

The server's two secret keys stay in `<dir>/secrets/` on the college's machine.
Students send only public keys and never receive the steward or system key. The CI
bridge (`node tools/sc.mjs evidence ... --as system`) runs on the college's side
and posts each CI run, which closes every issue whose ids all pass.

## See a whole team, recorded

```sh
specathon/run-team-sample.sh /tmp/team-sample     # about 30 seconds
```

Three students and three coding agents share one team server, import the LabLoan
spec's tasks, claim them in three concurrent rounds and close them on CI evidence.
The recorded output is [demo 08](../demos/08-team-labloan/).

## Give back: report defects, contribute, spread the word

Every project in the loop is open source. After a few weeks of building on it you
know where it hurts, and that is worth more to the projects than a star.

**Report defects** in the repository where the problem lives:

| What went wrong | Repository |
| --- | --- |
| Spec format, the playground, `@specifica/format` | [cogniumhq/specifica](https://github.com/cogniumhq/specifica) |
| The team server, claims, signing, `ticket-mcp` | [cogniumhq/sharedcontext](https://github.com/cogniumhq/sharedcontext) |
| Skill search and skill answers | [cogniumhq/skillsregistry](https://github.com/cogniumhq/skillsregistry) |
| `cognium scan`, false positives and negatives, the GitHub Action | [cogniumhq/cognium-dev](https://github.com/cogniumhq/cognium-dev) |
| The Cognium MCP server | [cogniumhq/cognium-mcp](https://github.com/cogniumhq/cognium-mcp) |
| The starter, `sc.mjs`, these scripts and docs | [cogniumhq/loop-demos](https://github.com/cogniumhq/loop-demos) |

Search open issues first. Open yours with the **Specathon report** form, which adds
the `specathon` label, and give the version, the exact command, what you expected,
what happened and the smallest sample that shows it. Where a repository does not
offer the form yet, start the title with `[specathon]`. Questions go to
[Discussions](https://github.com/cogniumhq/cognium-dev/discussions), not issues.
For a security problem, never post exploit details in public: email
[dev@cognium.net](mailto:dev@cognium.net) instead.

**Contribute.** Good first pull requests: a fix for a defect you reported, a missing
example or doc, a test fixture for a false positive, or a new loop demo for a stack
not covered yet. Keep each pull request small and link it to its issue.

**Spread the word.** List every issue and pull request you opened under
`contributions` in `team.json`; `npm run -s showcase` puts them in your README
showcase and your LinkedIn draft. Star the repositories you used, tag Cognium in
your post with `#CogniumAutonomousLoop`, and follow
[@cogniumhq](https://x.com/cogniumhq) and the
[Cognium Substack](https://cogniumhq.substack.com).

## Contact

Colleges: [dev@cognium.net](mailto:dev@cognium.net).

## For maintainers: the specathon label

GitHub only lets people with triage access label issues, so students cannot add
`specathon` themselves. Copy `issue-template/specathon.yml` to
`.github/ISSUE_TEMPLATE/specathon.yml` in each repository above and create the
`specathon` label there; GitHub then labels every issue opened with the form.
