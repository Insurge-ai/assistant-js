# Contributing

Bug reports and small fixes are welcome. For something bigger, open an issue first, so nobody
writes code we can't take.

## What is here, and what isn't

This repository has the npm package (`assistant/`) and a practice app (`starter/`). The assistant
itself, which answers, points and asks before it saves, runs on Insurge's servers and isn't here.
If it answered badly or pointed at the wrong thing, your Insurge contact can look at that session:
tell them when it happened.

The page API's types, the list reader and the card list come from
[`@insurge-ai/page-types`](https://www.npmjs.com/package/@insurge-ai/page-types). `starter/` is
generated. For a change to either, open an issue: we make it where it comes from.

## Reporting a bug

Say which version of `@insurge-ai/assistant` you use, what you did, what you expected and what
happened. Look in the browser's console first: lines that start with `Insurge embed:` often name
the cause. `InsurgeDemo.inspect()` opens a panel that shows what your page gave the assistant and
what came of it.

Issues are public. Leave out your tag's address, keys, and anything about your customers. The
inspector's **Copy** holds what your page sent and got back, so read it before you paste it.

A security problem goes to security@insurgeai.com, not to an issue. See [SECURITY.md](SECURITY.md).

## Making a change

```bash
cd assistant
npm ci
npm run typecheck && npm run build && npm test
```

`npm run test:browser` also runs the React hooks in Chromium. It needs Python 3.13 with Playwright.

In your pull request:

- Add a test that fails without your change.
- Add a line under **Unreleased** in `assistant/CHANGELOG.md`, written for someone who installs the
  package.
- Keep React and `@a2ui/*` optional: an app without them must still build.

Contributions are under the licence of the folder they are in: Apache-2.0 for `assistant/`, MIT for
`starter/`.
