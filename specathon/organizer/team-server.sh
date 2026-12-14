#!/usr/bin/env bash
# team-server.sh — start one team's SharedContext server and create its project.
# Run by the organiser (Cognium or college IT) on the machine that hosts the team server.
# Needs: sharedcontext-service and sharedcontext-steward (cargo install --locked sharedcontext), curl, openssl, python3.
#
#   ./team-server.sh <team-name> <dir> [port]
#
# Creates <dir>/ with service.json, policy.json and data/, keeps the two secret keys in <dir>/secrets/ (0600),
# starts the service on 127.0.0.1:<port> (default 7411) and signs project.created. Prints the project id.
# Students reach the server through the organiser's HTTPS proxy, or over an SSH tunnel for a lab trial.
set -euo pipefail
team="$1"; dir="$2"; port="${3:-7411}"
mkdir -p "$dir/secrets" && cd "$dir"
umask 077
[ -f secrets/system.key ]  || openssl rand -hex 32 > secrets/system.key
[ -f secrets/steward.key ] || openssl rand -hex 32 > secrets/steward.key
export SC_SYSTEM_KEY="$(cat secrets/system.key)" SC_STEWARD_KEY="$(cat secrets/steward.key)"
umask 022

cat > service.json <<EOF
{"format": "sharedcontext-service/1", "tenant": "$team", "data_dir": "data",
 "system_key_env": "SC_SYSTEM_KEY", "listen": "127.0.0.1:$port"}
EOF
steward_pub="$(sharedcontext-steward pubkey --key-env SC_STEWARD_KEY)"
if [ ! -f policy.json ]; then
  sharedcontext-service --init-policy policy.json --steward "$steward_pub" --config service.json >/dev/null
fi
python3 -I -c "import json; d=json.load(open('service.json')); d['policy_file']='policy.json'; json.dump(d, open('service.json','w'))"

sharedcontext-service --config service.json > service.out 2> service.log &
echo $! > service.pid
for _ in $(seq 1 40); do curl -sf "http://127.0.0.1:$port/readyz" >/dev/null && break; sleep 0.25; done
digest="$(grep -o '"policy":"sha256:[0-9a-f]*"' service.log | head -1 | cut -d'"' -f4)"
echo "server ready on 127.0.0.1:$port (policy $digest)"

if [ ! -f project.json ]; then
  sharedcontext-steward project-created --key-env SC_STEWARD_KEY --policy policy.json --policy-digest "$digest" \
    --name "$team" --submit "http://127.0.0.1:$port/mcp" 2>/dev/null > project.json
fi
python3 -I -c "import json; print('project', json.load(open('project.json'))['project'])"
