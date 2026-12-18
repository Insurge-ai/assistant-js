# Corner Bakery orders

A small app with the Insurge assistant in it, to try and to change.

```bash
npm run dev      # http://localhost:5173
```

Ask it which orders are waiting, or say "Add 6 croissants for Priya" and watch it fill in the
app's own form. Nothing is saved until you press Save order, or say yes.

| | |
|---|---|
| `src/assistant.ts` | what the assistant knows here and may do: start with this one |
| `src/orders.ts` | the app's own data and checks, kept in your browser |
| `src/App.tsx` | the screen |

Change a title or a starter question in `src/assistant.ts`, or give it another of the app's
functions: there is no way yet for it to mark an order as ready.
[Which call do I need?](https://docs.insurgeai.com/docs/developers/assistant/which-call)
