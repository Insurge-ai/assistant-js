# CLAUDE.md

Rules for this repo that the code does not say. The README has the layout and commands.

- This repository and both packages are public. No client names, internal hosts, people, keys or
  test-workspace details in code, comments, commits, issues or the changelog.
- The server side (the guide agent, the loader and widget, the A2UI translator, the dashboard)
  lives in `Insurge-ai/browser-control`, which is private, with the rigs that run it whole. To try a
  change against our stack, run City Lab from there (`testbed/lab/run.sh`); its A2UI chat builds
  from this checkout's `assistant/`.
- `starter/` is written by browser-control's `testbed/lab/make-starter.py` (README and LICENSE
  included), and it removes any file it did not write: change the starter there, not here.

- Nothing here points into `browser-control` by path. What both need comes from
  `@insurge-ai/page-types` at a pinned version; to change a page type, the list reader or the card
  list, change `packages/page-types` in browser-control, publish a new version there, then move the
  pin here.
- `dist/index.d.ts` inlines the page API (`tsup.config.mjs`, `dts.resolve`): an app installs
  `@insurge-ai/assistant` alone. After a build, `grep page-types dist/index.d.ts` must find nothing.
- React and `@a2ui/*` are optional peers, devDependencies only for the tests; never a dependency.
- Write for the client: the package README and `skill/` are what a client's developer (or their
  coding agent) reads. Plain words, no internal names.
- Changes reach `main` through pull requests, each with a line under Unreleased in the changelog. A
  release is a version bump in a pull request, then a GitHub release tagged `assistant-vX.Y.Z`, which
  publishes to npm (`publish.yml`). A person presses Publish release, never an agent: a version on
  npm stays, and after 72 hours it can only be deprecated, never taken back.
