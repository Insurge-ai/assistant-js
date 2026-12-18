---
name: insurge-assistant
description: Add the Insurge in-app assistant to a web app, or change what it can do there - the tag, panel(), context(), action(), records(), playbook(), settle(), files(), limits(), showMe(), and the React hooks from @insurge-ai/assistant/react. Use when wiring the assistant into an app, registering actions or a guided job, or debugging why it asked in the chat instead of on the app's own form.
---

# The Insurge assistant in an app

The assistant sits in the app, sees the page the person is on, answers, points, and does things
for them through the app's own functions, after a yes. The app registers what it can do from its
own page code; everything runs in the browser as the signed-in person. Insurge gets descriptions
and what the functions return, never the functions, keys or files.

`guide.md` beside this file is the full guide (13 sections). Every type is in
`@insurge-ai/assistant` (`import type { Action, Playbook } from "@insurge-ai/assistant"`).
Read the section of the guide for the call you are about to write before writing it.

## Install

`npx @insurge-ai/assistant init <tag address> --yes` in the app's folder writes one file of ours,
adds it to the layout or the entry file, and puts the address in `.env.local` (Next.js, Vite, React
Router, Create React App, a plain page). Without an address it makes a sandbox to try, on
`http://localhost` only. `--dry-run` first shows what it would change. `.insurge/` then holds the
sandbox's claim link, which is a key to it: never commit or print it. By hand:

```ts
import { install } from "@insurge-ai/assistant";
const assistant = install({ src: "https://demo.insurgeai.com/embed/YOUR_CODE.js" });   // from the dashboard
```

React: wrap the app in `<AssistantProvider src="…">` and use the hooks from
`@insurge-ai/assistant/react` (`useAction`, `useRecords`, `usePlaybook`, `useSettle`, `useFiles`,
`usePanel`, `useChat`, `useFacts`, `useLimits`, `useOn`, `useReady`, `useAssistant`). Each registers on mount
and takes it away on unmount, so put a screen's actions in that screen's component. Functions in
a definition always see the newest render's state; pass `deps` only when a name, title or schema
changes.

A chat of the app's own that draws A2UI: `useChat({ ..., a2ui: "insurge" })` and
`useInsurgeCards()` from `@insurge-ai/assistant/a2ui` (guide §11). Draw our catalog's cards with
its defaults, restyled with `--a2ui-*` variables, or name the app's own components in `own`.
Never draw a yes for a save there: that card stays ours.

Without the package: the tag, plus the early-call snippet from guide §1 in front of it. Single-page
app: register once after sign-in. Separate pages: on every page. On sign-out: `reset()`.

## The rules that are easy to get wrong

1. **`effect`**: `"read"` looks up, `"draft"` fills in on screen and saves nothing, `"save"` (or
   left out) changes something and runs only after the person's yes. A `read` must never save.
2. **One place to say yes, and it is the app's own.** Give a save `open` (the screen) and `form`
   (the form on it). The values are typed into the app's form; the pointer waits on the app's
   button; no card shows in the chat. Give `button` the words on that button and `check` what is
   worth a look. A card in the chat is only for a save with no button on screen.
3. **`execute` still saves**, through the app's API, and leaves the screen as the app's own
   button would (window shut, new row in the list).
4. **Never twice**: `execute` gets `{ id }`. Store it with the record and return the existing one
   when the same id comes again. Give `outcome(id)` so a reload mid-save can be answered.
5. **Throw words for the person** ("That time is taken. 11:00 is free."), never codes. Return
   only what is worth telling them (the first 4,000 characters are read).
6. **Names, not ids**: people say "Bruno". Register `records("pet", { find, name, ids })` and give
   the field `record: "pet"`; the function gets `found.pet`. Never an input like "the open one".
7. **`context()` replaces the last call each time**: send the whole object (person, role,
   `account`, `modules`, screen, selection) whenever the screen or selection changes. One
   `useFacts` per page, not one per component. It unlocks nothing; the server still checks.
8. **`limits()` only tightens**: `only_actions: true` stops it pressing the app's own save
   buttons; `never: ["Delete"]` leaves those words to the person.
9. **Private**: wrap what must never be read in `data-insurge-private`. It does not cover URLs,
   what they type, or what the app's functions return.
10. **Many at once**: a save asked for five times becomes one table with one yes and an `execute`
    per row, each with its own id. An import of 40 things: `preview` returns `groups`, `execute`
    is an `async function*` that `yield`s `{ done, of, now, items }`.
11. **A job of several steps**: `playbook({ key, title, steps, brief, rules })`. Each step has
    `open`, a `check` that reads what the page already knows (5 s), and `know` for what the
    assistant needs. `auto: true` ends a step the moment its check says done. `start(key, {mode})`
    with `do_it`, `with_me` or `suggest`.
12. **Limits of room**: 30 actions, 40 fields each, three levels deep. `preview` 6 s, `open` 4 s,
    `outcome` 8 s, `execute` 120 s (`timeout` up to 900).
13. `description`, `goal`, `brief`, `intro` and `rules` are for the assistant: write them in
    English. Titles and button words are put in the person's language by us.

## A save, whole

```ts
useAction({
  name: "add_test", title: "Add a test", button: "Save Test", check: "the price",
  description: "Adds a test to Test Master.",
  effect: "save",
  inputSchema: { type: "object", required: ["name", "price"], properties: {
    name: { type: "string", title: "Test name" },
    price: { type: "integer", title: "Price", unit: "₹" } } },
  there: ({ name }) => tests.find((t) => t.name === name),            // added already?
  preview: ({ price }) => {                                           // checks beyond type, required, enum
    if (price <= 0 || price > 50000) throw new Error("A price is between ₹1 and ₹50,000.");
    return {};
  },
  execute: async (input, { id }) => api.addTest({ ...input, saveId: id }),
  outcome: async (id) => { const t = await api.bySaveId(id); return t ? { state: "done", result: t } : { state: "none" }; },
  open: "/tests",
  form: { in: "#test-dialog", submit: "#test-save", open: () => openDialog(), close: () => closeDialog() },
});
```

## Check it

- Will the tag work on a site: `npx @insurge-ai/assistant verify <tag address> --origin <site>`.
- In the browser console: `await InsurgeDemo.check()` lists what is wrong with the install and what
  puts it right. Run it first when nothing shows, and after adding an action.
- Then `InsurgeDemo.inspect()` says what it waits for, where it asked and why,
  and which of each action's fields are found on the screen now. When it asked in the chat and the
  app's form was expected, it names the place that wasn't found.
- Without a browser: call `preview`, then `execute` with an id, then the same id again, and compare
  what the app holds. Also `outcome` for an id never seen, and an `execute` that fails half way.
- Then once in the browser in each of the three modes, and reload in the middle of a save.
