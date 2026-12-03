#!/bin/sh
# Starts db, valkey and cache in Docker generates the Prisma client and applies the migrations, for pnpm dev.
set -e
cd "$(dirname "$0")/../.."
docker compose --env-file env/local.env -f compose.yaml -f infra/compose.dev.yaml up -d --wait db valkey cache
cd apps/api
node --env-file=../../env/local.env node_modules/prisma/build/index.js generate
node --env-file=../../env/local.env node_modules/prisma/build/index.js migrate deploy
