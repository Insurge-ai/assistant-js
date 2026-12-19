# Insurge assistant for JavaScript

Put the Insurge assistant inside your own web app. It sees the page your person is on, answers,
points at things, and does tasks for them through your app's own screens and functions, always
asking before anything is saved.

| Folder | What it is |
|---|---|
| `assistant/` | [`@insurge-ai/assistant`](https://www.npmjs.com/package/@insurge-ai/assistant): puts the tag on your page, keeps calls made before it loads, every type of the page API, React hooks (`/react`) and our cards drawn with A2UI (`/a2ui`). |
| `starter/` | City Lab, bare: a small lab app with nothing of Insurge in it, to practise on. |

Try it in your own app, with no sign-up:

```bash
npx @insurge-ai/assistant init
```

Then the [quickstart](https://docs.insurgeai.com/docs/developers/assistant/quickstart). The
whole guide is at https://docs.insurgeai.com/docs/developers/assistant.

## What you need for your own agent

An Insurge workspace with the in-app assistant switched on. You make the agent in the Insurge
dashboard (what it knows, how it talks, what it may do) and copy its tag from the agent's Install
tab. The code here runs in your page; the assistant itself runs on Insurge and is not part of this
repository.

```bash
npm install @insurge-ai/assistant
```

The package is optional: the tag pasted into your page gives you the same calls.

## Working on it

```bash
cd assistant
npm install
npm run typecheck
npm run build        # dist/, with the page API's types inlined
npm test             # unit tests
npm run test:browser # the React hooks in a real Chromium (python3.13 + playwright)
```

```bash
cd starter && python3 -m http.server 4120   # then http://localhost:4120
```

The page API's types, the list reader and our card list come from
[`@insurge-ai/page-types`](https://www.npmjs.com/package/@insurge-ai/page-types), pinned in
`assistant/package.json`.

## Releasing

1. In a pull request: bump `version` in `assistant/package.json` (`npm version X.Y.Z
   --no-git-tag-version`), and move what is under Unreleased in `assistant/CHANGELOG.md` to
   `## X.Y.Z (YYYY-MM-DD)`. Merge it.
2. On GitHub, draft a release from `main` with the new tag `assistant-vX.Y.Z` and that part of the
   changelog, then press **Publish release**.

`.github/workflows/publish.yml` checks that the tag, the version and the changelog agree, runs the
tests and publishes to npm. A version with a dash, such as `1.0.0-beta.1`, goes out as `next`, so
`npm install` doesn't pick it up. A version that is on npm already is left alone.

A maintainer sets this up once, on npmjs.com: the package's settings, Trusted Publisher, GitHub
Actions, with organization `Insurge-ai`, repository `assistant-js` and workflow `publish.yml`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Security

Report a security problem to security@insurgeai.com, not in an issue. See [SECURITY.md](SECURITY.md).

## Licence

`assistant/` is under the Apache License 2.0 ([LICENSE](LICENSE)); `starter/` is under the MIT
licence ([starter/LICENSE](starter/LICENSE)). Copyright 2026 Insurge AI.
