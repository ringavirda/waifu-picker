# @waifu-picker/web

The website: React 19, Vite, react-router, Redux Toolkit and Tailwind. It holds views
only; server data, session and live updates come from `@waifu-picker/store`, agent
data and filter rules from `@waifu-picker/zzz`, colors from `@waifu-picker/tokens`.

    src/app        router, store, root layout
    src/pages      home, about, privacy, not found
    src/features   agents, polls, comments, likes, favorites, users

Commands, from the repository root:

    pnpm --filter @waifu-picker/web dev       http://localhost:5173, proxies /api, /socket.io and /zzz
    pnpm --filter @waifu-picker/web build     type check, then the files in dist
    pnpm --filter @waifu-picker/web preview   serve dist

`pnpm dev` at the root starts it together with the api and their dependencies.
