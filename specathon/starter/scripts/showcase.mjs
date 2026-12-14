// showcase.mjs — turn the team's evidence into a README showcase and one LinkedIn post per student.
//   node scripts/showcase.mjs            reads team.json, evidence.json, worklog.json, trace.json, .specifica/mvp/spec.md
// Writes SHOWCASE.md (paste it at the top of README.md) and linkedin/<key>.md. Every number comes from those files.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

const read = (p, fallback) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : fallback);
const team = read('team.json', null);
if (!team) { console.error('team.json is missing: copy team.example.json and fill it in'); process.exit(2); }
const evidence = read('evidence.json', null), worklog = read('worklog.json', { members: {} }), trace = read('trace.json', { rows: [] });
if (!evidence) { console.error('evidence.json is missing: run "npm run -s evidence > evidence.json" first'); process.exit(2); }
const spec = readFileSync('.specifica/mvp/spec.md', 'utf8');
const pitch = (spec.split('\n').find((l, i, a) => i > 0 && l.trim() && !l.startsWith('#')) ?? '').trim();
const reqs = [...spec.matchAll(/<!--block:req \{"id":"(req-\d{3})"[^>]*-->\n- \[[ x]\] (.*)/g)].map((m) => ({ id: m[1], text: m[2] }));
const edges = [...spec.matchAll(/<!--block:edge \{"id":"(edge-\d{3})"[^>]*-->\n- (.*)/g)].map((m) => ({ id: m[1], text: m[2] }));
const commitsBy = (name) => Number(execSync(`git log --author="^${name} " --oneline | wc -l`, { encoding: 'utf8' }).trim() || 0);
const e = evidence.evidence;
const badge = (k, v) => `![${k}](https://img.shields.io/badge/${encodeURIComponent(k).replace(/-/g, '--')}-${encodeURIComponent(v).replace(/-/g, '--')}-4d94ff)`;
const gate = e.highFindingsLeft === 0 ? 'clean' : `${e.highFindingsLeft} high open`;
const LOOP = 'Cognium Autonomous Loop';
// A contribution is a link to an issue or pull request a student opened on one of Cognium's open-source repositories.
const contrib = (url) => {
  const m = String(url).match(/github\.com\/([^/]+)\/([^/]+)\/(issues|pull)\/(\d+)/);
  return m ? { url, repo: `${m[1]}/${m[2]}`, kind: m[3] === 'pull' ? 'pull request' : 'issue', n: m[4] } : null;
};
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const skills = (team.skillsUsed ?? []).filter(Boolean);

const members = team.members.map((m) => {
  const w = worklog.members?.[m.key] ?? { claims: 0, notes: 0, closedOnEvidence: 0, tasksDone: 0 };
  return { ...m, ...w, commits: commitsBy(m.key) + (m.agent ? commitsBy(m.agent) : 0), given: (m.contributions ?? []).map(contrib).filter(Boolean) };
});

const md = `# ${team.app}

${pitch}

${badge('built with', LOOP)} ${badge('spec trace', `${e.traced}/${e.checks}`)} ${badge('cognium gate', gate)} ${badge('peer smoke test', e.smoke)}

Built spec-first by ${team.team} (${team.campus}) at the ${LOOP} Specathon, Track 1. The spec came first; each student's coding agent claimed tasks from the team's SharedContext server, and a task closed only when CI showed a passing test for every spec id it named.

## What it does

${reqs.map((r) => `- **${r.id}** ${r.text}`).join('\n')}

Edge cases it handles: ${edges.length}, listed in [the spec](.specifica/mvp/spec.md).

## Evidence

| Check | Result | Where |
| --- | --- | --- |
| Spec trace | ${e.traced} of ${e.checks} ids have a passing test named after them | \`npm run trace\` |
| Cognium gate | ${gate}; ${e.suppressions} finding(s) waived, each with a written reason | \`cognium scan . --severity high\`, [cognium.config.json](cognium.config.json) |
| Peer smoke test | ${e.smoke} | another team checked three random ids |

## Team

| Student | Role | Tasks closed on CI evidence | Commits (with their agent) |
| --- | --- | --- | --- |
${members.map((m) => `| ${m.linkedin ? `[${m.name}](${m.linkedin})` : m.name} | ${m.role} | ${m.closedOnEvidence} | ${m.commits} |`).join('\n')}

## Run it

\`\`\`bash
npm ci
npm test          # every test name starts with the spec id it checks
npm start         # then open http://localhost:3000
\`\`\`

${members.some((m) => m.given.length) ? `## Giving back

Defects we reported and fixes we sent to the open-source ${LOOP} repositories:

| Student | Contribution |
| --- | --- |
${members.flatMap((m) => m.given.map((c) => `| ${m.name} | [${c.repo} ${c.kind} #${c.n}](${c.url}) |`)).join('\n')}` : ''}

## Built with the ${LOOP}

The four open-source steps of the [${LOOP}](https://cognium.dev), as this team used them:

- **Approve the spec:** [Specifica](https://specifica.org), \`.specifica/\` in this repository
- **Find a skill:** [SkillsRegistry](https://skillsregistry.net)${skills.length ? `, ${skills.map((k) => `\`${k}\``).join(', ')}` : ', not used by this team'}
- **Claim the work:** [SharedContext](https://github.com/cogniumhq/sharedcontext), the team's signed task log
- **Check the change:** [Cognium Engine](https://cognium.dev/cognium-engine/), the security gate in CI

Started from [cogniumhq/loop-demos](https://github.com/cogniumhq/loop-demos). ${team.repo ? `Source: ${team.repo}` : ''}
`;
writeFileSync('SHOWCASE.md', md.replace(/\n{3,}/g, '\n\n'));

mkdirSync('linkedin', { recursive: true });
const others = (m) => members.filter((x) => x !== m).map((x) => x.name).join(' and ');
for (const m of members) {
  const did = m.closedOnEvidence ? `the ${m.closedOnEvidence} task${m.closedOnEvidence === 1 ? '' : 's'} we claimed closed only after CI proved every spec id ${m.closedOnEvidence === 1 ? 'it' : 'they'} named` : 'we kept the spec and the gate honest';
  const gave = m.given.length
    ? `\n\nI also gave back to the open-source stack: ${[['issue', 'defect report'], ['pull request', 'pull request']].map(([k, w]) => [m.given.filter((c) => c.kind === k).length, w]).filter(([n]) => n).map(([n, w]) => plural(n, w)).join(' and ')} to ${[...new Set(m.given.map((c) => c.repo))].join(', ')}.`
    : '';
  const post = `We built ${team.app} spec-first at the ${LOOP} Specathon. ${pitch}

I was the ${m.role.toLowerCase()} on a team of ${members.length} with ${others(m)}. My coding agent and I claimed work from our team's SharedContext server, and ${did}.${gave}

What the evidence says:
- ${reqs.length} requirements and ${edges.length} edge cases, ${e.traced} of ${e.checks} traced to passing tests named after them
- Cognium security gate: ${gate}
- Peer smoke test by another team: ${e.smoke}

What I learned: <one sentence in your own words, e.g. the bug a test caught, or a spec change you had to make>.

Code, spec and how to run it: ${team.repo || '<your repo link>'}
Built on the open-source ${LOOP}: https://github.com/cogniumhq

#CogniumAutonomousLoop #CogniumSpecathon #SpecFirst #OpenSource${team.campusTag ? ' #' + team.campusTag : ''}
`;
  writeFileSync(`linkedin/${m.key}.md`, post);
}
console.log(`wrote SHOWCASE.md and ${members.length} LinkedIn drafts in linkedin/ (${members.map((m) => m.key).join(', ')})`);
