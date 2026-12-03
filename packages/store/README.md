# @waifu-picker/store

The shared app logic: the Redux slices (`session`, `ui`), the RTK Query api, the
live socket wiring and the favorites logic over an injected storage.

`createAppStore(env)` takes the base URL and the socket as the thunk extra argument, so
the package reads no global and no DOM, and a React Native app can build its own store
from it. Rooms are counted per socket, rejoined and refetched after a reconnect.

    pnpm --filter @waifu-picker/store build
    pnpm --filter @waifu-picker/store test
