# kit

What a client installs to put the Insurge assistant in their own app, and the app we test that with.

| Folder | What it is |
|---|---|
| `assistant/` | `@insurge-ai/assistant`: puts our tag on the page, keeps calls made before it loads, every type of the page API, React hooks (`/react`), our cards drawn with A2UI (`/a2ui`). Its own README is the client-facing one. |
| `starter/` | City Lab, bare: a small lab app with nothing of Insurge in it. Testers add the assistant to it from the docs. |

The server side (the guide agent, the loader and widget, the A2UI translator, the dashboard
editors) lives in `Insurge-ai/browser-control`, as do the test rigs that run it whole (City Lab
with our backend, the CRM, the story runner under `testbed/`). The client docs are in
`insurge-documentation` (Developers › In-app assistant).

## What this repo shares with browser-control

One package, `@insurge-ai/page-types`, published from browser-control's `packages/page-types`:
the page API's types, the list reader (`lists.js`, the file the meeting host serves), our A2UI
card list, and the client guide. This repo pins a version in `assistant/package.json`. When the
loader's page API, the list reader or the card list changes there, browser-control publishes a new
version and this repo moves its pin. Nothing here points into browser-control by path.

## Working on it

```bash
cd assistant
npm install          # needs ~/.npmrc: //npm.pkg.github.com/:_authToken=${NPM_GITHUB_TOKEN}
npm run typecheck
npm run build        # dist/, with the page API's types inlined
npm test             # unit tests
npm run test:browser # the React hooks in a real Chromium (python3.13 + playwright)
```

```bash
cd starter && python3 -m http.server 4120   # then http://localhost:4120
```

To try a change against our whole stack, run City Lab from browser-control (`testbed/lab/run.sh`)
with its A2UI chat pointed at this checkout's `assistant/`.

## Releasing

Private, on GitHub Packages under the organisation. Bump `version` in `assistant/package.json`,
move `Unreleased` in `CHANGELOG.md` under it, then from `assistant/`: `npm publish` (runs the build)
and tag `assistant-vX.Y.Z`.
