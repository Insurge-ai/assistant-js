// After tsup: the list reader and its types, the same files the meeting host
// serves, so a server can read a list without a browser.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(dirname(fileURLToPath(import.meta.url)));
const repo = join(here, "..", "..");
copyFileSync(join(repo, "meeting_frontend", "public", "lists.js"), join(here, "dist", "lists.js"));
copyFileSync(join(repo, "packages", "page-types", "insurge-lists.d.ts"), join(here, "dist", "insurge-lists.d.ts"));
// react.js and a2ui.js import "./index" (and "./react"): point them at the built files.
for (const name of ["react.js", "a2ui.js"]) {
  const file = join(here, "dist", name);
  writeFileSync(file, readFileSync(file, "utf8").replace(/from "\.\/index"/g, 'from "./index.js"').replace(/from "\.\/react"/g, 'from "./react.js"'));
}
// The catalog, for a renderer of another kind (a2ui.js has it inside too).
copyFileSync(join(here, "src", "a2ui-catalog.json"), join(here, "dist", "a2ui-catalog.json"));
// The whole guide beside the coding-agent skill, so the folder works on its own.
copyFileSync(join(repo, "packages", "page-types", "README.md"), join(here, "skill", "guide.md"));
console.log("copied lists.js, insurge-lists.d.ts, a2ui-catalog.json, skill/guide.md");
