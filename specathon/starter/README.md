# Your team app

Built spec-first at the [Cognium Autonomous Loop](https://cognium.dev) Specathon,
from the starter in [cogniumhq/loop-demos](https://github.com/cogniumhq/loop-demos/tree/main/specathon).
Replace this file's top with your `SHOWCASE.md` when you finish (`npm run -s showcase`).

## How this repository works

| Loop step | Where it lives here |
| --- | --- |
| Approve the spec | `.specifica/`: principles, spec (requirements and edge cases with ids), design, tasks |
| Find a skill | Your coding agent searches SkillsRegistry; list the skills you used under `skillsUsed` in `team.json` |
| Claim the work | `node tools/sc.mjs claim-next --as agent-<role>` against your team's SharedContext server |
| Check the change | CI: `npm test`, `npm run trace` (every id has a passing test named after it), `cognium scan . --severity high` |

Give `SKILL.md` to your coding agent before it writes any code.

```sh
npm install
npm test
npm run trace
node tools/sc.mjs board        # every issue, its state and who holds it
```

Never commit `keys/` or a `.env` file; `.gitignore` already leaves them out.

When you submit, add the GitHub topic `cognium-specathon`
(`gh repo edit --add-topic cognium-specathon`) so your project is listed with the others,
and tag the commit you hand in: `git tag specathon-submission && git push --tags`.

## Found a defect in the tools?

Report it in the repository where it lives (see
[Give back](https://github.com/cogniumhq/loop-demos/tree/main/specathon#give-back-report-defects-contribute-spread-the-word))
and add the link under `contributions` in `team.json`.
