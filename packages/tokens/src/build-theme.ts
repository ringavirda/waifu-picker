import { writeFile } from "node:fs/promises";
import { themeCss } from "./theme.js";

await writeFile(new URL("./theme.css", import.meta.url), themeCss());
