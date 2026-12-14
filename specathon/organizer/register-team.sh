#!/usr/bin/env bash
# register-team.sh — let a team's students and their coding agents write to the team server.
# Run by the college's IT contact in the server's directory (the one team-server.sh made).
#
#   ./register-team.sh <dir> <port> person:<label>:<pubkey> agent:<label>:<pubkey>:<owner label> ...
#
# Students send only their PUBLIC keys (node sc.mjs keygen prints one). Each agent is owned by its student.
# Signs one project.policy_set with the steward key: the new registry takes effect on the next event.
set -euo pipefail
dir="$1"; port="$2"; shift 2
cd "$dir"
export SC_STEWARD_KEY="$(cat secrets/steward.key)"
project="$(python3 -I -c "import json; print(json.load(open('project.json'))['project'])")"

python3 -I - "$@" <<'EOF'
import json, sys
d = json.load(open('policy.json'))
labels = {}
for spec in sys.argv[1:]:
    parts = spec.split(':')
    role, label, pub = parts[0], parts[1], parts[2]
    labels[label] = pub
    entry = {"label": label, "role": role, "stage": "prod",
             "limits": {"events_per_min": 600, "open_claims": 3 if role == "person" else 2}}
    if role == "agent":
        entry["owner"] = labels[parts[3]]
    d["actors"][pub] = entry
json.dump(d, open('policy-team.json', 'w'), indent=1)
print(f"registry: {len(d['actors'])} actors")
EOF

# The steward tool names the registry's digest when given a wrong one; read it, then sign for real.
ref="$(sharedcontext-steward policy-set --key-env SC_STEWARD_KEY --policy policy-team.json \
        --policy-ref "sha256:$(printf '0%.0s' $(seq 64))" --project "$project" 2>&1 | grep -o 'sha256:[0-9a-f]\{64\}' | tail -1 || true)"
sharedcontext-steward policy-set --key-env SC_STEWARD_KEY --policy policy-team.json --policy-ref "$ref" \
  --project "$project" --submit "http://127.0.0.1:$port/mcp" 2>/dev/null \
  | python3 -I -c "import json,sys; d=json.load(sys.stdin); print('registered at seq', d['result']['seq'])"
