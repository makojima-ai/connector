// Reads the skills folder once. Run by itself, it writes skills.json for worker.mjs, because a Worker has no folders.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { argv } from "node:process";
import { fileURLToPath } from "node:url";

const here = (name) => new URL(name, import.meta.url);
export const { version } = JSON.parse(readFileSync(here("package.json"), "utf8"));
export const files = Object.fromEntries(readdirSync(here("skills/"), { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => {
  const path = `${entry.parentPath}/${entry.name}`;
  return [path.slice(fileURLToPath(here("skills/")).length).replaceAll("\\", "/").replace(/^\//, ""), readFileSync(path, "utf8")];
}));

if (argv[1] === fileURLToPath(import.meta.url)) writeFileSync(here("skills.json"), JSON.stringify({ version, files }));
