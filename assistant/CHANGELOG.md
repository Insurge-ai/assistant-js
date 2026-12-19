# Changelog

What changes for an app that installs the package. Versions below 1.0: a change that breaks
something raises the middle number and says so here.

## Unreleased

## 0.4.0 (2026-12-19)

Try it before you sign up.

- `npx @insurge-ai/assistant init`: the assistant in the app in this folder (Next.js, Vite, React
  Router, Create React App, or a plain page). With no address it makes a sandbox: no sign-up,
  `http://localhost` only, typed to, 50 questions a day, seven days, and a link to keep it. With
  your tag's address it sets up your own agent. It shows what it would change and waits for a yes.
- `init --new my-app`: a small orders app with an assistant in it that looks orders up and fills in
  the app's own form, to try and to change.
- A `panel()` is the one place to ask: an agent's ask box at the bottom of the page is put away
  while the panel is there. Before, both showed, and a first question asked in the panel of such
  an agent got no answer. This is in the tag, so every version of this package has it.
- `Problem.code` has `"sandbox_site"`: a sandbox's tag on a page that isn't on `http://localhost`.
- The types work on TypeScript's `nodenext` setting with library checks on. Before, they gave two
  errors there (TS2834 and TS2835).

## 0.3.0 (2026-12-18)

Errors that say what to change.

- `check()`: is all well with this install? In the browser's console, `await InsurgeDemo.check()`
  lists what is wrong, what puts each thing right, and a page about it. It also answers where the
  assistant can't show at all.
- `on("error", hear)` and `useOn("error", hear)`: each problem as it happens, for your error log.
- `npx @insurge-ai/assistant verify <tag> --origin <your site>`: will the tag work there? Exit code
  0 or 1, so it can sit in your deploy checks.
- `ready()` settles to false as soon as the tag can't work, not after 20 seconds, and `useReady()`
  gives `"loading"`, `"ready"` or `"off"`. A tag whose file never loads now says so in the console.
- On localhost the small test mark turns red when something is wrong. Press it for the inspector.
- `close()` now also shuts a `panel()` that floats at the side.
- Rupee amounts in our cards are grouped the Indian way: ₹15,30,118.
- Types: `identify()` needs an `email` (without one nothing was kept), and knows `company` and
  `role`; `Ending.reason` and `A2uiTaken.why` list the words we use; new `Limits`, `Person`,
  `Problem` and `CheckReport`.
- `useSettle()` registers the list again when its `key` changes, as `useAction` and `usePlaybook`
  do for theirs. Before, the list kept its first key unless you named it in `deps`.
- The README and the skill show the tag's address as it is in the dashboard, and link to the
  quickstart and the reference.

## 0.2.0 (2026-12-17)

- First public release, on npm under the Apache License 2.0. Nothing changes for an app that
  installed an earlier version, except where it comes from: no `.npmrc` or token is needed.
- Built from `@insurge-ai/page-types` (the page API's types, the list reader and the card list,
  shared with the loader) instead of paths into the repo, with its own React for the hook tests.
  Nothing changes for an app that installs it: the types are still inlined. It now lives in its
  own repository, Insurge-ai/assistant-js, with `@insurge-ai/page-types` from npm.
- `@insurge-ai/assistant/a2ui`: our cards in your own chat as A2UI 1.0. `useInsurgeCards()` gives
  the cards up now for `<A2uiSurface>`; our catalog's cards are drawn by default components,
  restyled with CSS variables, or by your own for any card you name (`own`). `insurgeCatalog()`
  for a renderer set up by hand; the catalog as `a2ui/catalog.json`. `@a2ui/react` and
  `@a2ui/web_core` are optional peers.
- The data board's charts, tables and figures in your chat: `Chart`, `Table` and `Figures` in the
  catalog (with A2UI's own `Column`, `Row`, `Card`, `Text` and `Divider` for a view that lays
  several out), drawn by default components or by yours (`own.Chart`…); `ChartData`, `TableData`,
  `FiguresData` and `formatValue()`.
- `chat({ a2ui: "insurge" | "basic" })`, `on("a2ui")` and `a2ui()` in the types, and `a2ui` among
  the calls that may be made before the tag has loaded.

## 0.1.3 (preview, before public npm)

- `form.saved`: for a form that stays on the screen after a save, a place that shows only then
  or a function that reads your own data. Without it such a form was taken as turned away, and
  the assistant said the save had not gone through.
- Lists: a name and the same name with an s or es on the end are asked about as one thing.

## 0.1.2 (preview, before public npm)

- Lists: `draft()` takes its columns from `find()`'s rows, so `name` and `fields` no longer
  narrow them in TypeScript (`fields: { price: … }` was an error).
- `settle()` takes `columns` at the top, so `{ table: "#review", ...draft }` heads the table with
  the draft's columns and shows each row's other values.
- The guide: the Install tab's name, the rule for `event()` names, and `to`/`from` shown on a field
  that isn't a record.

## 0.1.1 (preview, before public npm)

- React: functions anywhere in a definition now see the component's newest state, not only those
  at the top. A playbook step's `check` and `open`, and a form's `get` and `set`, used to keep the
  state of the render that registered them.

## 0.1.0 (preview, before public npm)

- `install()`, `assistant()`, `ready()`: the tag, the early-call queue and the flag that it has loaded.
- Every type of the page API, from `packages/page-types`.
- React: `AssistantProvider` and hooks for each call that registers something.
- `@insurge-ai/assistant/lists`: the list reader for a server.
- `skill/`: a skill for coding agents.
