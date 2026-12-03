import "reflect-metadata";
import { createApp } from "./bootstrap.js";
import { loadEnv } from "./config/env.js";

const env = loadEnv();
const { app } = await createApp(env);

app.enableShutdownHooks();
await app.listen(env.port);
