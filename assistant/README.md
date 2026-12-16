# @insurge-ai/assistant

The Insurge assistant in your own app. It sees the page your person is on, answers, points, and
does things for them through your app's own screens and functions, after a yes.

This package puts the tag on your page, keeps calls made before the tag has loaded, and brings
every type. The whole guide is in the docs: Developers › In-app assistant.

```bash
npm install @insurge-ai/assistant
```

It is private to the Insurge-ai organisation on GitHub Packages for now. Your `~/.npmrc` needs:

```
@insurge-ai:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NPM_GITHUB_TOKEN}
```

with a GitHub token that has `read:packages`.

## Any page

```ts
import { install } from "@insurge-ai/assistant";

const assistant = install({ src: "https://MEETING-HOST/embed/YOUR-CODE.js" });   // from the dashboard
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

## React

```tsx
import { AssistantProvider, useAction, useFacts, usePanel } from "@insurge-ai/assistant/react";

<AssistantProvider src="https://MEETING-HOST/embed/YOUR-CODE.js"><App /></AssistantProvider>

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
| `useAssistant()` | the object, for `ask()`, `start()`, `showMe()`, `open()` |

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
npm publish                       # GitHub Packages, with write:packages in ~/.npmrc
```
