# @waifu-picker/api

The Nest server: REST under `/api`, live updates over socket.io, Google login and
Postgres through Prisma 7. Request and response shapes are the zod schemas of
`@waifu-picker/contracts`.

    src/auth        Google login, the test login, the voter cookie
    src/polls       polls and votes
    src/teams       teams and their votes
    src/likes       likes of agents and polls
    src/comments    comments of agents, polls and teams
    src/users       profiles
    src/live        socket.io rooms and the valkey adapter, so every replica reaches every client
    src/session     express-session on valkey
    prisma          the schema and the migrations
    test            one folder per area

Routes: `GET /api/health`, `GET /api/me`, `GET /api/auth/google`, `POST /api/auth/logout`,
`/api/polls`, `/api/polls/:id/votes`, `/api/teams`, `/api/teams/:id`,
`/api/teams/:id/vote`, `/api/likes/:type/:id`, `/api/comments/:type/:id`,
`/api/users/:id`.

A vote or a like belongs to the signed-in user, or to the signed voter cookie
`waifu.voter` of an anonymous visitor; Postgres unique constraints allow one vote per
poll and one like per target for each of them.

Settings are read once at boot from the environment (see `src/config/env.ts` and
`env/local.env.example`). Commands, from the repository root:

    pnpm --filter @waifu-picker/api dev     watch mode, reads env/local.env, needs db and valkey
    pnpm --filter @waifu-picker/api build   generates the Prisma client, then tsc to dist
    pnpm --filter @waifu-picker/api seed    the two example polls, run after build
    pnpm --filter @waifu-picker/api test    the db suites need TEST_DATABASE_URL and TEST_VALKEY_URL
