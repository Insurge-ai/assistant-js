// Build of @insurge-ai/assistant: `npm run build` → dist/.
//
//   dist/index.js, index.d.ts   the tag, its early-call queue, and every type
//                               of the page API (@insurge-ai/page-types inlined)
//   dist/react.js, react.d.ts   hooks; React stays an import (optional peer)
//   dist/a2ui.js, a2ui.d.ts     our cards drawn with A2UI's React renderer
//                               (@a2ui/react and @a2ui/web_core: optional peers)
//   dist/a2ui-catalog.json      the catalog, as the server builds it
//   dist/lists.js               copied from @insurge-ai/page-types (the file
//                               the meeting host serves) by scripts/copy-assets.mjs
//
// A .mjs so meeting_frontend's tsc, which reads packages' .ts files through
// its symlinks, never sees it.

import { defineConfig } from "tsup";

export default defineConfig({
  entry: { index: "src/index.ts", react: "src/react.tsx", a2ui: "src/a2ui.tsx" },
  format: ["esm"],
  target: "es2020",
  platform: "browser",
  tsconfig: "tsconfig.json",
  // The page API's types are inlined, so a client installs this package alone.
  dts: { resolve: [/^@insurge-ai\/page-types(\/|$)/] },
  sourcemap: true,
  splitting: false,
  treeshake: false,
  // ./react stays an import of a2ui.js, or its context would be a second one.
  external: ["react", "react-dom", "react/jsx-runtime", /^@a2ui\//, "./index", "./index.js", "./react", "./react.js"],
  banner: { js: '"use client";' },
});
