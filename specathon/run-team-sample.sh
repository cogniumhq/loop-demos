#!/usr/bin/env bash
# run-team-sample.sh — one Track 1 team of the Cognium Autonomous Loop Specathon, end to end, on one machine,
# recorded as transcript.md (demos/08-team-labloan/records/transcript.md is one such run).
# Three students (spec owner, builder, gate owner), each with a coding agent, share one SharedContext
# team server. The build step replays the pilot's LabLoan code and tests (one commit per claimed task),
# so the run is repeatable; in the event each student's coding agent writes that code.
#
#   specathon/run-team-sample.sh <empty working dir>
# Needs: node 22.5+, git, npm, cognium@5 (npm i -g cognium@5), sharedcontext-service + sharedcontext-steward
# (cargo install --locked sharedcontext), curl, openssl, python3.
set -uo pipefail
HACK="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HACK/.." && pwd)"
EX="$ROOT/demos/08-team-labloan"
RUN="$(mkdir -p "$1" && cd "$1" && pwd)"
T="$RUN/transcript.md"; : > "$T"
PORT=7411
export SC_URL="http://127.0.0.1:$PORT/mcp" TZ=UTC

# ---------- recording helpers ----------
t0=$(date +%s)
part() { printf '\n## %s\n\n' "$1" >> "$T"; printf '\n== %s\n' "$1"; }
say()  { printf '%s\n\n' "$1" >> "$T"; }
# scrub: show paths relative to the run folder and the loop-demos clone, never this machine's
scrub() { if [ $# -gt 0 ]; then printf '%s' "$1" | scrub; else sed -e "s#$HACK/#specathon/#g" -e "s#$RUN/##g" -e "s#$RUN#.#g" -e "s#$HOME#~#g"; fi; }
# run <who> <dir> <command> — runs it, shows it as typed, keeps up to $MAXL lines of output
run() {
  local who="$1" dir="$2" cmd="$3" out rc
  out="$(cd "$dir" && bash -c "$cmd" 2>&1)"; rc=$?
  local shown="${dir#$RUN}"; shown="${shown#/}"
  printf '%s · `%s`\n\n```console\n$ %s\n%s\n```\n\n' "$who" "${shown:-.}" "$(scrub "$cmd")" \
    "$(printf '%s' "$out" | sed 's/\x1b\[[0-9;]*m//g' | scrub | head -n "${MAXL:-20}")" >> "$T"
  printf '%s\n' "$out" | sed 's/\x1b\[[0-9;]*m//g' | tail -n "${SHOW:-4}"
  return $rc
}
SERVER="$RUN/team-server"; REPO="$RUN/labloan-team"
sc() { echo "node tools/sc.mjs $*"; }
commit_as() { echo "git add -A && git -c user.name=$1 -c user.email=$1@team.local commit -q -m \"$2\" && git log -1 --format='%h %an %s'"; }

printf '# Cognium Autonomous Loop Specathon, Track 1: one team, recorded\n\nRecorded %s UTC. Node %s, cognium %s, git %s.\n' \
  "$(date -u +'%Y-%m-%d %H:%M')" "$(node --version)" "$(cognium --version | head -1 | awk '{print $NF}')" "$(git --version | awk '{print $3}')" >> "$T"

# ---------- 1. college IT: team server ----------
part "1. College IT starts the team server"
say "Run once per team by the college's IT contact. The two secret keys stay in \`team-server/secrets\`; students never see them."
run "College IT" "$RUN" "$HACK/organizer/team-server.sh labloan-team team-server $PORT"

# ---------- 2. students: keys ----------
part "2. Each student makes two keys: one for themself, one for their coding agent"
say "Students send only the printed public keys to the college's IT contact. In the event each student does this on their own laptop."
mkdir -p "$REPO"; cp -r "$HACK/starter/." "$REPO/"; (cd "$REPO" && npm install --silent >/dev/null 2>&1)
for s in spec build gate; do
  run "Student ($s)" "$REPO" "$(sc keygen student-$s) && $(sc keygen agent-$s)"
done
PUB() { (cd "$REPO" && node tools/sc.mjs pub "$1"); }
regargs=""
for s in spec build gate; do regargs+=" person:student-$s:$(PUB student-$s) agent:agent-$s:$(PUB agent-$s):student-$s"; done
out="$("$HACK/organizer/register-team.sh" "$SERVER" "$PORT" $regargs 2>&1)"
printf 'College IT · `.`\n\n```console\n$ specathon/organizer/register-team.sh team-server %s \\\n    person:student-spec:<public key> agent:agent-spec:<public key>:student-spec \\\n    person:student-build:… agent:agent-build:…:student-build person:student-gate:… agent:agent-gate:…:student-gate\n%s\n```\n\n' "$PORT" "$out" >> "$T"; echo "$out"

# ---------- 3. spec owner: spec and tasks ----------
part "3. Spec owner writes the spec and turns its tasks into team issues"
cp -r "$EX/.specifica/." "$REPO/.specifica/"
run "Spec owner" "$REPO" "git init -q -b main && $(commit_as student-spec 'Spec: LabLoan MVP (7 requirements, 8 edge cases)')"
SHOW=3 run "Spec owner" "$REPO" "npm run -s trace | tail -3"
run "Spec owner" "$REPO" "$(sc import .specifica/mvp/tasks.md --as student-spec) | tee tasks.tsv"
say "Seven tasks name spec ids, so they become issues that close only on CI evidence. T8 names none, so it is a plain task a person marks done."

# ---------- 4..6. builders: three rounds of claim, build, push, CI ----------
node_of() { grep -m1 "$1" "$RUN/.claims" | cut -f1; }
replay() { # task id -> files that agent commits
  local t="$1" files=""
  if [ "$t" = T1 ]; then
    cp -r "$EX/src" "$REPO/"
    python3 -I - "$REPO/package.json" "$EX/package.json" <<'EOF'
import json, sys
team, ex = json.load(open(sys.argv[1])), json.load(open(sys.argv[2]))
team['dependencies'] = ex['dependencies']; team['scripts']['start'] = 'node --disable-warning=ExperimentalWarning src/server.js'
for k in ('test', 'test:tap'):
    team['scripts'][k] = team['scripts'][k].replace('node --test', 'node --disable-warning=ExperimentalWarning --test')
json.dump(team, open(sys.argv[1], 'w'), indent=2)
EOF
    (cd "$REPO" && npm install --silent >/dev/null 2>&1)
  fi
  mkdir -p "$REPO/test"; cp "$EX"/test/"$t".*.test.js "$REPO/test/" 2>/dev/null || true
}
round=0
ci_run() { # the team's CI on push, then the college's CI bridge posts evidence
  local run_id="ci-$1" sha
  sha="$(cd "$REPO" && git rev-parse --short HEAD)"
  SHOW=2 run "CI" "$REPO" "npm test 2>&1 | grep -E '^# (tests|pass|fail)' && npm run -s trace | tail -1"
  MAXL=12 run "CI bridge (college IT)" "$REPO" "SC_KEYS=../team-server/secrets node tools/sc.mjs evidence --trace trace.json --run $run_id --sha $sha --as system"
}
for agents in "spec build gate" "spec build gate" "spec"; do
  round=$((round + 1))
  part "$((round + 3)). Round $round: agents claim, build and push"
  : > "$RUN/.claims"
  say "The agents ask for work at the same moment. The server reserves a different issue for each."
  cmd=""; for a in $agents; do cmd+="$(sc claim-next --as agent-$a) & "; done; cmd+="wait"
  out="$(cd "$REPO" && bash -c "$cmd" 2>&1)"; printf '%s\n' "$out" | grep -E '^tk_' >> "$RUN/.claims"
  printf 'Builders · `labloan-team`\n\n```console\n$ %s\n%s\n```\n\n' "$cmd" "$out" >> "$T"; echo "$out"
  if [ $round = 1 ]; then
    first="$(grep -v 'agent-gate$' "$RUN/.claims" | head -1 | cut -f1)"
    say "Fair play: one agent tries to take a task another agent already holds."
    run "Builder (gate)" "$REPO" "$(sc claim "$first" --as agent-gate)"
    say "Closing before CI has proven anything is refused too."
    run "Builder (spec)" "$REPO" "$(sc close "$first" --run ci-0)"
  fi
  for a in $agents; do
    line="$(grep "agent-$a\$" "$RUN/.claims")"; [ -z "$line" ] && continue
    node="$(printf '%s' "$line" | cut -f1)"; tid="$(printf '%s' "$line" | cut -f2 | grep -o '^T[0-9]*')"
    replay "$tid"
    title="$(printf '%s' "$line" | cut -f2 | cut -c4- | sed 's/ (.*//')"
    run "Agent ($a)" "$REPO" "$(commit_as agent-$a "$tid: $title")"
    sha="$(cd "$REPO" && git rev-parse --short HEAD)"
    run "Agent ($a)" "$REPO" "node tools/sc.mjs note $node 'Built $tid in commit $sha, with tests named by its spec ids' --as agent-$a"
  done
  ci_run $round
  SHOW=9 run "Team" "$REPO" "$(sc board --names student-spec,student-build,student-gate,agent-spec,agent-build,agent-gate)"
done

# ---------- 7. gate owner: gate, CI task, spec status ----------
part "7. Gate owner runs the Cognium gate and closes the CI task"
cp "$EX/cognium.config.json" "$REPO/"; cp "$HACK/starter/.github/workflows/ci.yml" "$REPO/.github/workflows/ci.yml"
run "Gate owner" "$REPO" "$(commit_as student-gate 'T8: CI workflow and scan config (one justified suppression)')"
SHOW=3 run "Gate owner" "$REPO" "cognium scan . --severity high 2>&1 | tail -3"
t8="$(grep '^T8' "$REPO/tasks.tsv" | cut -f2)"
run "Gate owner" "$REPO" "$(sc done "$t8" --run ci-3 --as student-gate)"

# ---------- 8. peer smoke test ----------
part "8. Another team smoke-tests three random spec ids"
PIN=smoke-pin
(cd "$REPO" && PORT=3456 DB_PATH="$RUN/smoke.db" ASSISTANT_PIN=$PIN LAB_TZ=Asia/Kolkata node --disable-warning=ExperimentalWarning src/server.js >/dev/null 2>&1 &)
sleep 1.5
run "Peer team" "$REPO" "curl -s -o /dev/null -w 'req-001 add item -> %{http_code}\n' -d 'name=Oscilloscope&category=Electronics&asset_tag=EL-001&pin=$PIN' localhost:3456/items"
run "Peer team" "$REPO" "curl -s -o /dev/null -d 'item_id=1&student_id=S1&start=2026-12-20T10:00&end=2026-12-20T12:00' localhost:3456/bookings; curl -s -o /dev/null -w 'edge-001 overlapping booking -> %{http_code}\n' -d 'item_id=1&student_id=S2&start=2026-12-20T11:00&end=2026-12-20T13:00' localhost:3456/bookings"
run "Peer team" "$REPO" "curl -s 'localhost:3456/availability?start=2026-12-20T11:00&end=2026-12-20T11:30' | grep -o 'Booked until[^<]*'"
pkill -f "src/server.js" 2>/dev/null || true; sleep 0.3

# ---------- 9. work log and evidence ----------
part "9. Work log and evidence file"
MAXL=40 run "Team" "$REPO" "$(sc worklog --members student-spec:agent-spec,student-build:agent-build,student-gate:agent-gate) | tee worklog.json"
MAXL=40 run "Team" "$REPO" "TEAM='Sample team' APP=LabLoan npm run -s evidence -- --smoke pass | tee evidence.json"

# ---------- 10. show your work ----------
part "10. Show your work: README showcase and LinkedIn drafts"
say "The team fills team.json once: names, roles, LinkedIn links, the repository address, and links to any issues or pull requests each student sent to the open-source repositories. The names here are placeholders."
cat > "$REPO/team.json" <<'JSON'
{"team": "Sample team", "campus": "Local sample", "campusTag": "", "app": "LabLoan",
 "repo": "https://github.com/<your-org>/labloan",
 "members": [
  {"name": "Student A", "role": "Spec owner", "key": "student-spec", "agent": "agent-spec", "linkedin": ""},
  {"name": "Student B", "role": "Builder", "key": "student-build", "agent": "agent-build", "linkedin": ""},
  {"name": "Student C", "role": "Gate owner", "key": "student-gate", "agent": "agent-gate", "linkedin": ""}]}
JSON
run "Team" "$REPO" "npm run -s showcase"
MAXL=60 run "Team" "$REPO" "cat linkedin/student-build.md"

secs=$(( $(date +%s) - t0 ))
printf '\nWhole run: %dm %02ds on this machine.\n' $((secs / 60)) $((secs % 60)) >> "$T"
kill "$(cat "$SERVER/service.pid")" 2>/dev/null || true
echo "transcript: $(scrub "$T") ($secs s)"
