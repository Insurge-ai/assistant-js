# For coding agents

A small React app (Vite) with the Insurge assistant in it. The orders and people are made up and
stay in the browser.

- Before writing a call to the assistant, read `node_modules/@insurge-ai/assistant/skill/SKILL.md`.
  The whole guide is `guide.md` beside it.
- `src/assistant.ts` is everything the assistant knows and may do here. `src/orders.ts` is the
  app's own data and checks: the assistant calls those, it holds none of its own.
- The tag's address is `VITE_INSURGE_TAG` in `.env.local`. `.insurge/` holds the sandbox's claim
  link, which is a key to it: never commit or print it.
- `npm run dev` runs it on http://localhost:5173. In the browser's console, `await
  InsurgeDemo.check()` says what is wrong with the install, and `InsurgeDemo.inspect()` why the
  assistant did what it did.
