import { configureStore } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import { baseApi as api } from "../network/base.js";
import type { AppEnv } from "./env.js";
import { sessionReducer, uiReducer } from "./slices.js";

/**
 * Builds the store: the RTK Query cache, the session and the ui slices.
 * The env is the thunk extra argument, so queries read the base URL and the socket from it.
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
  return store;
};

export type AppStore = ReturnType<typeof createAppStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
