// Rewrites data/birthdays.json, agent id to "MM-DD", from the ZenlessData datamine.
// Agents the datamine lacks go in data/birthdays.manual.json, which this never touches.
// Run: pnpm --filter @waifu-picker/zzz birthdays
import { writeFile } from "node:fs/promises";

type Row = Record<string, string | number>;

const DATA = "https://raw.githubusercontent.com/malu-no996/ZenlessData/master/";
const ENKA =
  "https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/zzz/avatars.json";
const MONTHS = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
const OUT = new URL("../data/birthdays.json", import.meta.url);

const get = async <T>(url: string): Promise<T> => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return (await response.json()) as T;
};

const [config, text, enka] = await Promise.all([
  get<Record<string, Row[]>>(`${DATA}FileCfg/PartnerConfigTemplateTb.json`),
  get<Record<string, string>>(`${DATA}TextMap/TextMap_ENTemplateTb.json`),
  get<Record<string, unknown>>(ENKA),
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

const out: Record<string, string> = {};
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
