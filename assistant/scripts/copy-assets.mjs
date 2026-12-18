// After tsup: the list reader and its types, the same files the meeting host
// serves, so a server can read a list without a browser. They, the catalog and
// the guide come from @insurge-ai/page-types, the one thing this package shares
// with the loader; nothing here reaches outside this folder.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(dirname(fileURLToPath(import.meta.url)));
const shared = dirname(createRequire(import.meta.url).resolve("@insurge-ai/page-types/package.json"));
copyFileSync(join(shared, "lists.js"), join(here, "dist", "lists.js"));
copyFileSync(join(shared, "insurge-lists.d.ts"), join(here, "dist", "insurge-lists.d.ts"));
// The built files and their types import each other by full name ("./index.js"): Node
// asks for it, and so does TypeScript on Node's own settings (nodenext).
for (const name of ["react.js", "a2ui.js", "index.d.ts", "react.d.ts", "a2ui.d.ts"]) {
  const file = join(here, "dist", name);
  writeFileSync(file, readFileSync(file, "utf8").replace(/(from ["'])(\.\/(?:index|react|insurge-lists))(["'])/g, "$1$2.js$3"));
}
// The catalog, for a renderer of another kind (a2ui.js has it inside too).
copyFileSync(join(shared, "a2ui-catalog.json"), join(here, "dist", "a2ui-catalog.json"));
// The whole guide beside the coding-agent skill, so the folder works on its own.
copyFileSync(join(shared, "README.md"), join(here, "skill", "guide.md"));
console.log("copied lists.js, insurge-lists.d.ts, a2ui-catalog.json, skill/guide.md from @insurge-ai/page-types");
