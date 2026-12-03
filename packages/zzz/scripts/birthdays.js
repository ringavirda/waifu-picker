// Rewrites src/birthdays.json, agent id to "MM-DD", from the ZenlessData datamine.
// Agents the datamine lacks go in src/birthdays.manual.json, which this never touches.
// Run: pnpm --filter @waifu-picker/zzz birthdays
import { writeFile } from "node:fs/promises";

const DATA = "https://raw.githubusercontent.com/malu-no996/ZenlessData/master/";
const ENKA =
  "https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/zzz/avatars.json";
const MONTHS = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
const OUT = new URL("../src/birthdays.json", import.meta.url);

const get = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
};

const [config, text, enka] = await Promise.all([
  get(`${DATA}FileCfg/PartnerConfigTemplateTb.json`),
  get(`${DATA}TextMap/TextMap_ENTemplateTb.json`),
  get(ENKA),
]);

// Column names are hashed and change between game versions, so they are found by
// their values: the id column is the one a `Partner_Name_<id>` cell repeats.
const rows = Object.values(config)[0];
const sample = Object.entries(rows[0]);
const values = new Set(sample.map(([, value]) => value));
const idKey = sample.find(([, v]) => values.has(`Partner_Name_${v}`))?.[0];
const dayKey = sample.find(([, v]) =>
  `${v}`.startsWith("Partner_Birthday_"),
)?.[0];
if (!idKey || !dayKey) throw new Error("id or birthday column not found");

const out = {};
for (const row of rows) {
  const id = String(row[idKey]);
  if (!(id in enka)) continue;
  const [month, day] = text[row[dayKey]].split(" ");
  const mm = String(MONTHS.indexOf(month.toUpperCase()) + 1).padStart(2, "0");
  out[id] = `${mm}-${day.padStart(2, "0")}`;
}
const sorted = Object.fromEntries(Object.entries(out).sort());
await writeFile(OUT, `${JSON.stringify(sorted, null, 2)}\n`);
const missing = Object.keys(enka).filter((id) => !(id in out));
console.log(
  `${Object.keys(out).length} birthdays; missing ${missing.join(", ")}`,
);
