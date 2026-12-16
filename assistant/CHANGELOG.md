# Changelog

## 0.1.1 (internal test)

- React: functions anywhere in a definition now see the component's newest state, not only those
  at the top. A playbook step's `check` and `open`, and a form's `get` and `set`, used to keep the
  state of the render that registered them.

## 0.1.0 (internal test)

- `install()`, `assistant()`, `ready()`: the tag, the early-call queue and the flag that it has loaded.
- Every type of the page API, from `packages/page-types`.
- React: `AssistantProvider` and hooks for each call that registers something.
- `@insurge-ai/assistant/lists`: the list reader for a server.
- `skill/`: a skill for coding agents.
