# @waifu-picker/contracts

The zod schemas and types of every request, response and live event, the
room names and the id patterns. The api validates with them and the store types its
calls with them. No browser or server code.

`src` is flat, one file per area (`polls`, `teams`, `social`, `users`, `live`, `ids`); the test is in `test`.

    pnpm --filter @waifu-picker/contracts build
    pnpm --filter @waifu-picker/contracts test
