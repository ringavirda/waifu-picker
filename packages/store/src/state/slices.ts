import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { SessionUser } from "@waifu-picker/contracts";
import { authApi } from "../network/endpoints/auth.js";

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
      .addMatcher(
        authApi.endpoints.getMe.matchFulfilled,
        (state, { payload }) => {
          state.user = payload.user;
          state.loginEnabled = payload.loginEnabled;
          state.loaded = true;
        },
      )
      .addMatcher(authApi.endpoints.logout.matchFulfilled, (state) => {
        state.user = null;
      });
  },
});

export interface UiState {
  /** A message for the user, or null. */
  notice: string | null;
}

const uiSlice = createSlice({
  name: "ui",
  initialState: { notice: null } as UiState,
  reducers: {
    setNotice(state, action: PayloadAction<string | null>) {
      state.notice = action.payload;
    },
  },
});

export const sessionReducer = sessionSlice.reducer;
export const uiReducer = uiSlice.reducer;
export const { setNotice } = uiSlice.actions;
