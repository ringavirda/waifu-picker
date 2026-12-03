import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { SessionUser } from "@waifu-picker/contracts";
import { api } from "./api.js";

export interface SessionState {
  user: SessionUser | null;
  loginEnabled: boolean;
  /** False until the first answer of `getMe`. */
  loaded: boolean;
}

const sessionSlice = createSlice({
  name: "session",
  initialState: {
    user: null,
    loginEnabled: false,
    loaded: false,
  } as SessionState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addMatcher(api.endpoints.getMe.matchFulfilled, (state, { payload }) => {
        state.user = payload.user;
        state.loginEnabled = payload.loginEnabled;
        state.loaded = true;
      })
      .addMatcher(api.endpoints.logout.matchFulfilled, (state) => {
        state.user = null;
      });
  },
});

export type ConnectionState = "connecting" | "connected" | "disconnected";

export interface UiState {
  connection: ConnectionState;
  /** A message for the user, or null. */
  notice: string | null;
}

const uiSlice = createSlice({
  name: "ui",
  initialState: { connection: "connecting", notice: null } as UiState,
  reducers: {
    setConnection(state, action: PayloadAction<ConnectionState>) {
      state.connection = action.payload;
    },
    setNotice(state, action: PayloadAction<string | null>) {
      state.notice = action.payload;
    },
  },
});

export const sessionReducer = sessionSlice.reducer;
export const uiReducer = uiSlice.reducer;
export const { setConnection, setNotice } = uiSlice.actions;
