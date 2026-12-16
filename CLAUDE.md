# CLAUDE.md

Rules for this repo that the code does not say. The README has the layout and commands.

- Nothing here points into `browser-control` by path. What both need comes from
  `@insurge-ai/page-types` at a pinned version; to change a page type, the list reader or the card
  list, change `packages/page-types` in browser-control, publish a new version there, then move the
  pin here.
- `dist/index.d.ts` inlines the page API (`tsup.config.mjs`, `dts.resolve`): an app installs
  `@insurge-ai/assistant` alone. After a build, `grep page-types dist/index.d.ts` must find nothing.
- React and `@a2ui/*` are optional peers, devDependencies only for the tests; never a dependency.
- Write for the client: the package README and `skill/` are what a client's developer (or their
  coding agent) reads. Plain words, no internal names.
- Changes reach `main` through pull requests. A release is a version bump, `npm publish` from
  `assistant/`, and an `assistant-vX.Y.Z` tag.
