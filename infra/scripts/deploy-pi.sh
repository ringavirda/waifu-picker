#!/usr/bin/env bash
# Deploys a ref of this repository to the Pi: DEPLOY_HOST=user@host bash infra/scripts/deploy-pi.sh [ref]
# ref is a branch or tag name, default master. Builds and runs the cluster on the host.
set -euo pipefail
cd "$(dirname "$0")/../.."
ref=${1:-master}
host=${DEPLOY_HOST:?set DEPLOY_HOST to user@host}
dir=stacks/waifu-picker

git bundle create - "$ref" | ssh "$host" "mkdir -p $dir && cd $dir && { [ -d .git ] || git init -q; } && cat > ../waifu-picker.bundle && git fetch -q ../waifu-picker.bundle $ref && git checkout -q --detach FETCH_HEAD"
ssh "$host" "cd $dir && docker compose -f compose.yaml -f infra/compose.pi.yaml up -d --build --wait && docker compose exec -T api node dist/seed/main.js"
