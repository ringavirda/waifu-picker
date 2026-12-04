# waifu-picker

A web app for browsing the agents of Zenless Zone Zero, running polls about them and
ranking teams of three. Anyone can open an agent, filter the list, like and vote, browse the teams and vote
them up and down; the votes, likes and comments arrive on every open screen live. Signing
in with Google is optional and lets you comment, make polls and teams, and make a poll
from a team, and gives you a profile and your own polls and teams.

It is the lesson 8 example: one page grown into a single-page app with a server,
a database and a cluster. The old plain-TypeScript version is kept under the tag
`history/react-picker-plain`, and every old branch under a `history/<branch>` tag.

## Layout

    apps/web            the website: React 19, Vite, react-router, Redux Toolkit, Tailwind
    apps/api            the Nest server: REST, socket.io live updates, Google login, Prisma
    packages/contracts  zod schemas and types of every request, response and live event
    packages/zzz        the agent data join and the filter rules
    packages/store      the Redux slices, the RTK Query api and the live socket wiring
    packages/tokens     colors and spacing as TypeScript, and the Tailwind theme built from them
    packages/config     shared tsconfig and ESLint presets
    infra               nginx configs, Dockerfiles, compose overlays, scripts
    env                 one environment file per target: local.env.example, pi.env.example
    compose.yaml        the cluster

contracts, zzz, store and tokens hold no browser code, so another app (React Native
later) can reuse them. Every package is named `@waifu-picker/<folder>`, and
workspaces depend on each other with `workspace:*`.

A package keeps its code in `src`, grouped by area where it has several, its tests in
`test` mirroring `src`, and data files outside `src`. The api keeps `src` and `test` the
same way.

## Where each piece of state lives

| State                                          | Where                               | File                                                                                           |
| ---------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------- |
| Form inputs, open menus                        | component state                     | `apps/web/src/features/*`                                                                      |
| Signed-in user, login switched on or off       | `session` slice                     | `packages/store/src/state/slices.ts`                                                           |
| Notices                                        | `ui` slice                          | `packages/store/src/state/slices.ts`                                                           |
| Polls, teams, votes, likes, comments, profiles | RTK Query cache                     | `packages/store/src/network/api.ts`                                                            |
| Live updates into that cache                   | room subscriptions                  | `packages/store/src/network/live.ts`                                                           |
| Agent filters                                  | URL search params                   | `apps/web/src/features/agents/AgentFilters.tsx`                                                |
| Light or dark theme                            | localStorage, key `theme`           | `apps/web/src/features/theme/useTheme.ts`, the inline script in `apps/web/index.html`          |
| Favorite agents                                | localStorage, key `waifu:favorites` | `packages/store/src/favorites/favorites.ts`, `apps/web/src/features/favorites/useFavorites.ts` |
| Everything durable                             | Postgres                            | `apps/api/prisma/schema.prisma`                                                                |
| Sessions, live events between api replicas     | valkey                              | `apps/api/src/session`, `apps/api/src/live`                                                    |

## Requirements

- Node.js 24 (`engines` in `package.json`), and pnpm: run `corepack enable` once.
- Docker with compose, for the cluster and for the database during development.

## The cluster

    cp env/local.env.example env/local.env
    pnpm cluster

or, without pnpm, the command that script runs:

    docker compose --env-file env/local.env up --build --wait

Then open http://localhost:8080. Seven containers start:

| Service   | Image or build                | Role                                                                    |
| --------- | ----------------------------- | ----------------------------------------------------------------------- |
| `proxy`   | nginx                         | the only published port (`PROXY_PORT`, 8080), balances the api replicas |
| `web`     | nginx                         | serves the built site                                                   |
| `api`     | `infra/docker/api.Dockerfile` | the Nest server, two replicas                                           |
| `migrate` | the api image                 | applies the database migrations, then exits                             |
| `db`      | postgres:18-alpine            | the data                                                                |
| `valkey`  | valkey/valkey:9-alpine        | sessions and the live bus between the replicas                          |
| `cache`   | nginx                         | caches the agent data and icons from Enka                               |

Try it:

    curl localhost:8080/api/health               the answer names the replica; repeat it to see both
    curl -I localhost:8080/zzz/store/avatars.json   X-Cache-Status is MISS, then HIT

Seed the two example polls once with
`docker compose --env-file env/local.env exec api node dist/seed/main.js`.
`env/local.env` holds placeholders that are only fine locally; the api refuses to
start with an https `PUBLIC_URL` and one of them. Compose reads no environment file
unless it is named with `--env-file`, so every compose command here names one.

`pnpm cluster:down` keeps the data in volumes; add `-v` to throw it away.

## Development

    cp env/local.env.example env/local.env
    pnpm install
    pnpm dev

`pnpm dev` starts db, valkey and cache in Docker (ports from `env/local.env`), applies the
migrations, builds the packages and then runs the web on http://localhost:5173
and the api on port 3000. Vite proxies `/api`, `/socket.io` and `/zzz` to them.

The checks, in this order:

    pnpm lint
    pnpm build
    pnpm typecheck
    pnpm test

## Tests

Unit tests always run. The api suites that need Postgres and valkey run when both
variables are set, and are reported as skipped otherwise:

    docker compose --env-file env/local.env -f compose.yaml -f infra/compose.dev.yaml up -d --wait db valkey
    export TEST_DATABASE_URL=postgresql://waifu:local-only@localhost:5432/waifu
    export TEST_VALKEY_URL=redis://localhost:6379
    pnpm test

The tests migrate the database, never delete rows, and make their own users and polls.
The test login (`POST /api/auth/test-login`) exists only when `TEST_LOGIN=1`; the
cluster test overlay switches it on:

    docker compose --env-file env/local.env -f compose.yaml -f infra/compose.test.yaml up -d --build --wait

## Google login: make your own client

Without keys the app runs and the login button says that login is not configured.
To switch it on:

1. In the Google Cloud console create a project.
2. Under APIs and services, Google Auth platform, set up the consent screen
   (external, your own address as test user).
3. Create credentials, OAuth client ID, application type Web application.
4. Add the authorized redirect URIs
   `http://localhost:8080/api/auth/google/callback` (the cluster) and
   `http://localhost:5173/api/auth/google/callback` (`pnpm dev`).
5. Put the two values in `env/local.env`:

       GOOGLE_CLIENT_ID=<your-client-id>
       GOOGLE_CLIENT_SECRET=<your-client-secret>

6. Restart the cluster or `pnpm dev`.

The app asks for the `profile` scope only. A Google subject id listed in
`ADMIN_GOOGLE_IDS` (comma-separated) may delete any poll or comment.

## Deploy

The same compose files run on a server behind a reverse proxy; see
[infra/README.md](infra/README.md).
