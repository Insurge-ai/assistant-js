// After tsup: the list reader and its types, the same files the meeting host
// serves, so a server can read a list without a browser.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(dirname(fileURLToPath(import.meta.url)));
const repo = join(here, "..", "..");
copyFileSync(join(repo, "meeting_frontend", "public", "lists.js"), join(here, "dist", "lists.js"));
copyFileSync(join(repo, "packages", "page-types", "insurge-lists.d.ts"), join(here, "dist", "insurge-lists.d.ts"));
// react.js imports "./index": point it at the built file.
const react = join(here, "dist", "react.js");
writeFileSync(react, readFileSync(react, "utf8").replace(/from "\.\/index"/g, 'from "./index.js"'));
// The whole guide beside the coding-agent skill, so the folder works on its own.
copyFileSync(join(repo, "packages", "page-types", "README.md"), join(here, "skill", "guide.md"));
console.log("copied lists.js, insurge-lists.d.ts, skill/guide.md");
