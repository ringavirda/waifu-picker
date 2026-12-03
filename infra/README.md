# infra

Everything the cluster is made of, besides the code.

    nginx/proxy.conf   the entry: round robin over the api replicas, /socket.io, /zzz, write limit
    nginx/web.conf     the built site, with the single-page fallback to index.html
    nginx/cache.conf   the cache of the Enka agent data and icons
    docker/            Dockerfiles of web and api, built with the repository root as context,
                       each with its own <name>.Dockerfile.dockerignore beside it
    compose.dev.yaml   publishes db, valkey and cache on 127.0.0.1 for pnpm dev and the tests
    compose.test.yaml  switches the test login on
    compose.pi.yaml    the server overlay: no published port, joins the `edge` network
    scripts/           dev-deps.sh starts the dependencies of pnpm dev

The files are combined with `-f`:

    docker compose -f compose.yaml -f infra/compose.dev.yaml up -d --wait db valkey cache

## Deploy

On the server the stack lives in a folder next to a `.env` that exists only there:
database user, name and password, `SESSION_SECRET`, `COOKIE_SECRET` (32 characters or
more, not starting with `local-only`), `PUBLIC_URL` with the https address and,
optionally, the Google keys and `ADMIN_GOOGLE_IDS`. Generate secrets on the server
with `openssl rand -hex 32` and never commit the file.

    docker compose -f compose.yaml -f infra/compose.pi.yaml up -d --build --wait

The proxy joins the external network `edge` under the alias `waifu-proxy`, where the
public reverse proxy forwards the site's host name to it. That proxy must pass `Host`
and `X-Forwarded-Proto`, so the Google redirect address and the Secure cookies come
out right, and may answer 404 on `/api/auth/test-login`.
