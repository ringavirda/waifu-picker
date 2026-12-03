import { createAppStore, createLiveSocket } from "@waifu-picker/store";

export const store = createAppStore({
  baseUrl: "",
  socket: createLiveSocket(""),
});
