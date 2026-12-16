// Build of @insurge-ai/assistant: `npm run build` → dist/.
//
//   dist/index.js, index.d.ts   the tag, its early-call queue, and every type
//                               of the page API (packages/page-types inlined)
//   dist/react.js, react.d.ts   hooks; React stays an import (optional peer)
//   dist/lists.js               copied from meeting_frontend/public/lists.js
//                               by scripts/copy-assets.mjs, for a server
//
// A .mjs so meeting_frontend's tsc, which reads packages' .ts files through
// its symlinks, never sees it.

import { defineConfig } from "tsup";

export default defineConfig({
  entry: { index: "src/index.ts", react: "src/react.tsx" },
  format: ["esm"],
  target: "es2020",
  platform: "browser",
  tsconfig: "tsconfig.json",
  dts: true,
  sourcemap: true,
  splitting: false,
  treeshake: false,
  external: ["react", "react-dom", "react/jsx-runtime", "./index", "./index.js"],
  banner: { js: '"use client";' },
});
