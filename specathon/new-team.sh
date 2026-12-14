#!/usr/bin/env bash
# new-team.sh — start a team repository for the Cognium Autonomous Loop Specathon from specathon/starter.
#
#   specathon/new-team.sh <new folder>        e.g. specathon/new-team.sh ../my-team-app
#
# Copies the starter (spec templates, SKILL.md for coding agents, tools/sc.mjs, CI, scripts), makes it a git
# repository on branch main and installs its dev dependencies. Needs Node 22.5+, npm and git.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
dest="${1:?usage: specathon/new-team.sh <new folder>}"
[ -e "$dest" ] && [ -n "$(ls -A "$dest" 2>/dev/null)" ] && { echo "$dest exists and is not empty" >&2; exit 1; }
node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>22||(a===22&&b>=5)?0:1)' \
  || { echo "need Node 22.5 or newer (found $(node --version))" >&2; exit 1; }
mkdir -p "$dest"
cp -r "$HERE/starter/." "$dest/"
cd "$dest"
git init -q -b main
npm install --silent
echo "team repository ready in $(pwd)"
echo "next: node tools/sc.mjs keygen student-<role> && node tools/sc.mjs keygen agent-<role>, then send both public keys to your college's organiser"
