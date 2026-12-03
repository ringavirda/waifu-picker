import { configureStore } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import { api } from "./api.js";
import type { AppEnv } from "./env.js";
import { sessionReducer, setConnection, uiReducer } from "./slices.js";

/**
 * Builds the store: the RTK Query cache, the session and the ui slices.
 * The env is the thunk extra argument, so queries read the base URL and the socket from it,
 * and the connection state of the socket is kept in the ui slice.
 * @param env base URL and live socket of this app
 */
export const createAppStore = (env: AppEnv) => {
  const store = configureStore({
    reducer: {
      [api.reducerPath]: api.reducer,
      session: sessionReducer,
      ui: uiReducer,
    },
    middleware: (getDefault) =>
      getDefault({ thunk: { extraArgument: env } }).concat(api.middleware),
  });
  store.dispatch(
    setConnection(env.socket.connected ? "connected" : "connecting"),
  );
  env.socket.on("connect", () => store.dispatch(setConnection("connected")));
  env.socket.on("disconnect", () =>
    store.dispatch(setConnection("disconnected")),
  );
  return store;
};

export type AppStore = ReturnType<typeof createAppStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
