import { test } from "node:test";
import assert from "node:assert/strict";

import { EARLY_CALLS, assistant, following, install, ready, takeAway } from "../index.ts";

/** Just enough of a page: a head that keeps what is put in it. */
function page() {
  const added: any[] = [];
  const doc = {
    head: { appendChild: (el: any) => added.push(el) },
    querySelector: (sel: string) => (sel.includes("data-insurge-assistant") ? added.find((el) => "data-insurge-assistant" in el.attrs) ?? null : null),
    createElement: (_tag: string) => {
      const attrs: Record<string, string> = {};
      return {
        attrs, src: "", async: false,
        setAttribute(k: string, v: string) { attrs[k] = v; if (k === "src") this.src = v; },
        getAttribute(k: string) { return k === "src" ? this.src : attrs[k] ?? null; },
      };
    },
  };
  const w: any = { document: doc, setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms) };
  return { w, added };
}

test("the queue keeps every early call, in order, with what waits for it", async () => {
  const { w } = page();
  const d: any = assistant(w);
  for (const name of EARLY_CALLS) assert.equal(typeof d[name], "function", name);
  const asked = d.context({ role: "Front desk" });
  d.action({ name: "find" });
  assert.equal(d._q.length, 2);
  assert.deepEqual([d._q[0][0], d._q[1][0]], ["context", "action"]);
  assert.deepEqual(Array.from(d._q[0][1]), [{ role: "Front desk" }]);
  // What the tag does on arrival: answer the waiting call.
  d._q[0][2](true);
  assert.equal(await asked, true);
  // The same object every time, so a page may hold on to it.
  assert.equal(assistant(w), d);
});

test("install adds the tag once, async, with the inspector when asked", () => {
  const { w, added } = page();
  const d = install({ src: "https://chat.example/embed/abc.js", inspect: true }, w);
  assert.equal(added.length, 1);
  assert.equal(added[0].src, "https://chat.example/embed/abc.js");
  assert.equal(added[0].async, true);
  assert.ok("data-inspect" in added[0].attrs);
  assert.equal(install({ src: "https://chat.example/embed/abc.js" }, w), d);
  assert.equal(added.length, 1);
});

test("install refuses a second assistant, and an address that isn't one", () => {
  const { w } = page();
  install({ src: "https://chat.example/embed/abc.js" }, w);
  assert.throws(() => install({ src: "https://chat.example/embed/other.js" }, w), /already on this page/);
  assert.throws(() => install({ src: "abc.js" } as any, page().w), /tag's address/);
});

test("an object the page already has is kept, not replaced", () => {
  const { w } = page();
  const real = { context: () => true };
  w.InsurgeDemo = real;
  assert.equal(assistant(w), real);
});

test("ready: true once the tag says it has loaded, false when it never does", async () => {
  const { w } = page();
  assistant(w);
  setTimeout(() => { w.__insurgeDemoLoaded = true; }, 150);
  assert.equal(await ready(2000, w), true);
  const other = page().w;
  assistant(other);
  assert.equal(await ready(250, other), false);
});

test("ready: false at once when the tag says why it can't work here", async () => {
  const { w } = page();
  assistant(w);
  setTimeout(() => { w.__insurgeDemoOff = { code: "agent_off" }; }, 120);
  const started = Date.now();
  assert.equal(await ready(10_000, w), false);
  assert.ok(Date.now() - started < 2000);
  // Switched off under an open page: it was loaded, and no longer works.
  w.__insurgeDemoLoaded = true;
  assert.equal(await ready(10_000, w), false);
});

test("a tag whose file never loads says so, and answers who waits", async (t) => {
  const said = t.mock.method(console, "error", () => {});
  const { w, added } = page();
  w.location = { origin: "https://app.example" };
  const d: any = install({ src: "https://chat.example/embed/abc.js" }, w);
  const heard: any[] = [];
  d.on("error", (p: any) => heard.push(p.code));
  d.context({ role: "Front desk" });
  const early = d.check();
  added[0].onerror();
  assert.deepEqual(heard, ["tag_not_loaded"]);
  for (const report of [await early, await d.check()]) {
    assert.equal(report.ok, false);
    assert.equal(report.site, "https://app.example");
    assert.match(report.problems[0].fix, /script-src lacks https:\/\/chat\.example/);
  }
  assert.equal(await ready(10_000, w), false);
  assert.match(String(said.mock.calls[0].arguments[0]), /tag_not_loaded/);
  // The rest waits for a tag that loads later.
  assert.deepEqual(d._q.map((c: any) => c[0]), ["on", "context"]);
});

test("takeAway undoes a function now, and a promised one when it comes", async () => {
  let n = 0;
  takeAway(() => n++);
  assert.equal(n, 1);
  let later!: (f: () => void) => void;
  takeAway(new Promise((r) => { later = r; }));
  later(() => n++);
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(n, 2);
  takeAway(undefined);
  takeAway(true);
  takeAway(Promise.reject(new Error("off")));
});

test("following: functions call the newest definition, values stay as given", async () => {
  const newest: { current: any } = { current: { name: "find", title: "Find", execute: (x: number) => x + 1 } };
  const def = following(newest);
  assert.equal(def.name, "find");
  assert.equal(def.execute(1), 2);
  newest.current = { name: "renamed", title: "Find", execute: (x: number) => x + 10 };
  assert.equal(def.execute(1), 11);
  assert.equal(def.name, "find");
  // A generator still hands back its iterator, which the tag drives.
  newest.current = { name: "find", async *execute() { yield { done: 1 }; return "ok"; } };
  const again = following(newest);
  const it = again.execute();
  assert.equal(typeof it.next, "function");
  assert.deepEqual((await it.next()).value, { done: 1 });
  // A function that went away says so.
  newest.current = { name: "find" };
  assert.throws(() => again.execute(), /no longer there/);
});

test("following: functions inside steps and forms follow the newest render too", () => {
  // A React render's state, as a step's check and a form's field read it.
  const render = (count: number) => ({
    key: "setup",
    steps: [{ key: "add", check: () => count >= 3, open: () => `open at ${count}` }],
    form: { fields: { price: { get: () => count * 10, set: (v: number) => v + count } } },
    at: new Date(0),
  });
  const newest: { current: any } = { current: render(1) };
  const def: any = following(newest);
  assert.equal(def.steps[0].check(), false);
  newest.current = render(3);
  assert.equal(def.steps[0].check(), true);
  assert.equal(def.steps[0].open(), "open at 3");
  assert.equal(def.form.fields.price.get(), 30);
  assert.equal(def.form.fields.price.set(5), 8);
  // Plain values stay as they were given; a date is a value, not walked.
  assert.equal(def.steps[0].key, "add");
  assert.ok(def.at instanceof Date);
  // A step that went away says so by its place.
  newest.current = { ...render(4), steps: [] };
  assert.throws(() => def.steps[0].check(), /steps\.0\.check is no longer there/);
});
