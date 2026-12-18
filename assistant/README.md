# @insurge-ai/assistant

The Insurge assistant in your own app. It sees the page your person is on, answers, points, and
does things for them through your app's own screens and functions, after a yes.

This package puts the tag on your page, keeps calls made before the tag has loaded, and brings
every type.

- [Quickstart](https://docs.insurgeai.com/docs/developers/assistant/quickstart): one page and one function, until it answers
- [Which call do I need?](https://docs.insurgeai.com/docs/developers/assistant/which-call): every call by what you want it to do
- [Reference](https://docs.insurgeai.com/docs/developers/assistant/reference): every call, hook and option

## Try it now

In your app's folder (Next.js, Vite, React Router, Create React App, or a plain page):

```bash
npx @insurge-ai/assistant init
```

It makes a sandbox assistant and puts it in your app, after showing you what it would change. No
sign-up. A sandbox works on `http://localhost` only, is typed to, answers 50 questions a day and is
deleted after seven days; the claim link it prints keeps it. No app at hand?
`npx @insurge-ai/assistant init --new my-app` makes a small one.

To make the sandbox it sends your app's name (from `package.json`, or `--name`), and nothing else
about your app.
`--dry-run` shows the plan and stops; a script or a coding agent needs `--yes`.

## With your own agent

You need an Insurge workspace with the in-app assistant switched on. The tag's address
(`https://demo.insurgeai.com/embed/YOUR_CODE.js` below) is on your agent's Install tab in the
Insurge dashboard, where you also decide what the assistant knows and may do.

```bash
npx @insurge-ai/assistant init https://demo.insurgeai.com/embed/YOUR_CODE.js
```

Or by hand, with `npm install @insurge-ai/assistant` and the code below. The package is optional:
the tag pasted into your page gives you the same calls.

## Any page

```ts
import { install } from "@insurge-ai/assistant";

const assistant = install({ src: "https://demo.insurgeai.com/embed/YOUR_CODE.js" });   // from the dashboard
assistant.panel({ title: "Clinic helper" });
assistant.context({ role: "Front desk", modules: ["Registration"] });
assistant.action({
  name: "find_patient", title: "Find a patient", effect: "read",
  inputSchema: { type: "object", properties: { name: { type: "string" } }, required: ["name"] },
  execute: ({ name }) => api.patients.search(name),
});
```

`install()` adds the tag once and returns `InsurgeDemo`, the same object the tag fills in when it
arrives. `ready()` settles to true once it has. Every type of the page API comes from here:
`import type { Action, Playbook } from "@insurge-ai/assistant"`.

## When nothing shows

In the browser's console:

```js
await InsurgeDemo.check()
```

It lists what is wrong, and for each thing what to change and a page about it. To ask from a
terminal or your deploy checks, before anyone opens the page:

```bash
npx @insurge-ai/assistant verify https://demo.insurgeai.com/embed/YOUR_CODE.js --origin https://app.example.com
```

In your code, `ready()` settles to false as soon as the tag can't work here, and
`assistant.on("error", (problem) => …)` hears each problem as it happens.
[Every problem and its fix](https://docs.insurgeai.com/docs/developers/assistant/troubleshooting)

## React

```tsx
import { AssistantProvider, useAction, useFacts, usePanel } from "@insurge-ai/assistant/react";

<AssistantProvider src="https://demo.insurgeai.com/embed/YOUR_CODE.js"><App /></AssistantProvider>

function Patients({ user }) {
  usePanel({ title: "Clinic helper" });
  useFacts({ screen: "Patients", role: user.role });
  useAction({ name: "find_patient", title: "Find a patient", effect: "read", execute: ... });
}
```

Each hook registers when its component mounts and takes the thing away when it unmounts, so a
screen's actions exist only while that screen is up. The functions in a definition always see
your component's newest state; give `deps` when its name, title or schema should change.

| Hook | Call |
|---|---|
| `useAction(def, deps?)` | `action()` |
| `useRecords(kind, def, deps?)` | `records()` |
| `usePlaybook(def, deps?)` | `playbook()` |
| `useSettle(def, deps?)`, `useFiles(def, deps?)` | `settle()`, `files()` |
| `usePanel(opts?, deps?)`, `useChat(def, deps?)` | `panel()`, `chat()` |
| `useFacts(facts)` | `context()`: one per page, each call replaces the last |
| `useLimits(def)` | `limits()`: it only gets tighter, so it is never undone |
| `useOn(type, hear)` | `on()` |
| `useReady()` | `"loading"`, `"ready"` or `"off"`: show your own help when it is off |
| `useAssistant()` | the object, for `ask()`, `start()`, `showMe()`, `open()` |

## Our cards in your chat (A2UI)

If your chat draws [A2UI](https://a2ui.org) 1.0 with its React renderer, it can draw our cards
(the job's checklist, a question, the choices, a save's summary) among its own messages. Install
the renderer beside this package: `npm i @a2ui/react @a2ui/web_core`.

```tsx
import { useChat } from "@insurge-ai/assistant/react";
import { A2uiSurface, useInsurgeCards } from "@insurge-ai/assistant/a2ui";

function Conversation({ messages }) {
  useChat({ place: () => partSlot.current, composer: true, a2ui: "insurge" });
  const cards = useInsurgeCards({ onWrong: (why) => addLine(why) });   // an answer that doesn't fit
  return <>{messages}{cards.map((s) => <A2uiSurface key={s.id} surface={s} />)}</>;
}
```

`"insurge"` sends our own catalog, drawn here by default components; `"basic"` sends A2UI's basic
components, which any A2UI renderer draws. Either way a save's yes stays in our part (the place
`place()` gives): your copy of a save only brings ours forward.

**In your design.** The default components follow the `--a2ui-*` variables (colours, border,
radius), the same ones A2UI's basic components use, or `--insurge-card-ink`, `-soft`,
`-background`, `-line`, `-accent`, `-on-accent` and `-radius` for our cards alone. To draw a card
with a component of your own, name it:

```tsx
useInsurgeCards({ own: { JobCard: MyChecklist, Choices: MyQuickReplies } });

function MyChecklist({ card, words, mode, checkStep, stop }: JobCardProps) { … }
```

The data board's answers are cards too: `Chart`, `Table` and `Figures`. The default chart draws
bars, lines, areas, pies and donuts in plain SVG (the series take `--insurge-chart-1` to `-6`), and
every other kind as the table of its numbers; to draw them with your own chart library, name
yours: `own: { Chart: MyChart }`. Its `block` is a `ChartData`: the kind, `x`, `series`, `unit` and
`rows`, the same numbers our board shows.

Each gets the card's data (`SaveCardData`, `OpenQuestionData`, `JobCardData`, `ChoicesData`), its
labels in the person's language (`words`, with `say(words, key, fill)` to fill a label's
places), and plain functions for what can be pressed. The catalog itself is
`@insurge-ai/assistant/a2ui/catalog.json`, for a renderer of another kind.

## A list on your server

```ts
import "@insurge-ai/assistant/lists";          // sets the global InsurgeLists
const sheets = await InsurgeLists.read(buffer, "tests.xlsx");
```

The same reader the page gets from `await InsurgeDemo.lists()`. No AI, nothing sent anywhere.

## For coding agents

`skill/SKILL.md` in this package teaches Claude Code, Cursor and the like our calls and our rules.
Copy the folder into `.claude/skills/insurge-assistant/` (Claude Code) or point your agent at it.

## Working on this package

```bash
npm install && npm run build      # dist/
npm test                          # the loader, the queue, the helpers (Node)
npm run test:browser              # the hooks in a real React and Chromium
```

`template/` is the app `init --new` makes.

How to report a bug or send a change is in [CONTRIBUTING.md](https://github.com/Insurge-ai/assistant-js/blob/main/CONTRIBUTING.md).

## Licence

Apache License 2.0 (`LICENSE`). Copyright 2026 Insurge AI. Security problems go to
security@insurgeai.com, not to an issue.
