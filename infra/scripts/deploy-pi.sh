#!/usr/bin/env bash
# Deploys a ref of this repository to the Pi: DEPLOY_HOST=user@host bash infra/scripts/deploy-pi.sh [ref]
# ref is a branch or tag name, default master. Builds and runs the cluster on the host.
# Refuses to deploy unless env/pi.env on the host sets every key of env/pi.env.example here;
# only key names are compared, no value leaves the host.
set -euo pipefail
cd "$(dirname "$0")/../.."
ref=${1:-master}
host=${DEPLOY_HOST:?set DEPLOY_HOST to user@host}
dir=stacks/waifu-picker
keys='s/^[[:space:]]*\(export[[:space:]]\{1,\}\)\{0,1\}\([A-Za-z_][A-Za-z0-9_]*\)[[:space:]]*=.*/\2/p'

if ! remote=$(ssh "$host" "test -f $dir/env/pi.env && sed -n '$keys' $dir/env/pi.env"); then
  echo "deploy-pi: cannot read $dir/env/pi.env on $host; copy env/pi.env.example there and fill it in" >&2
  exit 1
fi
missing=$(comm -23 <(sed -n "$keys" env/pi.env.example | sort -u) <(printf '%s\n' "$remote" | sort -u))
if [ -n "$missing" ]; then
  echo "deploy-pi: $host:$dir/env/pi.env lacks keys of env/pi.env.example:" $missing >&2
  exit 1
fi

git bundle create - "$ref" | ssh "$host" "mkdir -p $dir && cd $dir && { [ -d .git ] || git init -q; } && cat > ../waifu-picker.bundle && git fetch -q ../waifu-picker.bundle $ref && git checkout -q --detach FETCH_HEAD"
ssh "$host" "cd $dir && docker compose --env-file env/pi.env -f compose.yaml -f infra/compose.pi.yaml up -d --build --wait && docker compose --env-file env/pi.env exec -T api node dist/seed/main.js"
