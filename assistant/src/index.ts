// @insurge-ai/assistant: the assistant in your own app, from npm.
//
// The script tag your Insurge dashboard gives you does the work; this package
// puts that tag on the page for you, keeps the calls made before it has
// loaded, and brings the types. The guide is README.md beside this file.
//
//   import { install } from "@insurge-ai/assistant";
//   const assistant = install({ src: "https://demo.insurgeai.com/embed/YOUR_CODE.js" });
//   assistant.context({ role: "Front desk" });       // fine before the tag has loaded
//
// Nothing here talks to us: it only adds the tag.

import type { CheckReport, InsurgeDemo, Problem } from "@insurge-ai/page-types/insurge-demo";

export type * from "@insurge-ai/page-types/insurge-demo";
export type { Lists, Grid } from "@insurge-ai/page-types/insurge-lists";

/** Every call that may be made before the tag has loaded. The tag takes the
 *  queue over when it arrives and keeps the same object, so hold on to it. */
export const EARLY_CALLS = [
  "open", "close", "start", "identify", "ask", "context", "event", "dataAuth", "reset", "on",
  "action", "records", "playbook", "panel", "chat", "settle", "files", "lists", "limits",
  "words", "refresh", "inspect", "showMe", "a2ui", "check",
] as const;

type Queued = [string, IArguments | unknown[], (value: unknown) => void];
interface Early { _q?: Queued[] }

export interface InstallOptions {
  /** The tag's address, from the dashboard: the agent's Install tab, On your site. */
  src: string;
  /** The inspector, for you while you build: says what it waits for and why.
   *  Allowed on localhost or where the tag has data-inspect; it opens on
   *  inspect(), and again after a reload once it was open. */
  inspect?: boolean;
  /** Where the tag goes. document.head when left out. */
  into?: Element;
}

const TAG_MARK = "data-insurge-assistant";

/** The object the page talks to: the real one once the tag has loaded, a
 *  queue that becomes it until then. Safe to call more than once. */
export function assistant(w: Window & { InsurgeDemo?: InsurgeDemo } = window): InsurgeDemo {
  if (w.InsurgeDemo) return w.InsurgeDemo;
  const early: Record<string, unknown> & Early = { _q: [] };
  for (const name of EARLY_CALLS) {
    early[name] = function (this: unknown) {
      const args = arguments;
      return new Promise((done) => early._q!.push([name, args, done]));
    };
  }
  w.InsurgeDemo = early as unknown as InsurgeDemo;
  return w.InsurgeDemo;
}

/** Puts the tag on the page once, and gives back the object to call. A second
 *  call with the same address does nothing more; another address is refused,
 *  because one page has one assistant. */
export function install(opts: InstallOptions, w: Window & typeof globalThis = window): InsurgeDemo {
  if (!opts || typeof opts.src !== "string" || !/^https?:\/\//.test(opts.src)) {
    throw new Error("install({ src }) needs the tag's address from your Insurge dashboard");
  }
  const found = w.document.querySelector<HTMLScriptElement>(`script[${TAG_MARK}]`);
  if (found) {
    if (found.getAttribute("src") !== opts.src) {
      throw new Error("The assistant is already on this page with another address: " + found.getAttribute("src"));
    }
    return assistant(w);
  }
  const object = assistant(w);
  const tag = w.document.createElement("script");
  tag.src = opts.src;
  tag.async = true;
  tag.setAttribute(TAG_MARK, "");
  if (opts.inspect) tag.setAttribute("data-inspect", "");
  tag.onerror = () => notLoaded(opts.src, w);
  (opts.into ?? w.document.head).appendChild(tag);
  return object;
}

/** What the tag leaves on the page: that it works, or why it doesn't. */
interface Marks { __insurgeDemoLoaded?: boolean; __insurgeDemoOff?: Problem }

/** The tag's file never came, so nothing of ours is there to say so: we do,
 *  and answer who waits. The calls stay queued for a tag that loads later. */
function notLoaded(src: string, w: Window & typeof globalThis): void {
  const { origin } = new URL(src);
  const why: Problem = {
    code: "tag_not_loaded",
    text: `The assistant's tag didn't load from ${origin}.`,
    fix: `Open ${src} in a new tab. If it shows a script, something on this page stops it: an ad blocker, or a Content-Security-Policy whose script-src lacks ${origin}.`,
    docs: "https://docs.insurgeai.com/docs/developers/assistant/troubleshooting#tag_not_loaded",
    stops: true,
  };
  (w as Marks).__insurgeDemoOff = why;
  console.error(`Insurge embed: ${why.text} ${why.fix} (${why.code}: ${why.docs})`);
  const report: CheckReport = {
    ok: false, problems: [why], site: w.location?.origin ?? "", test: false, frame: "not_opened",
    gives: { actions: [], records: [], playbooks: [], lists: [], files: false },
  };
  const d = assistant(w) as unknown as Early & { check: () => Promise<CheckReport> };
  d.check = () => Promise.resolve(report);
  for (const call of [...(d._q ?? [])]) {
    if (call[0] === "check") d._q!.splice(d._q!.indexOf(call), 1)[0][2](report);
    const [type, hear] = call[0] === "on" ? Array.from(call[1]) : [];
    if (type === "error" && typeof hear === "function") hear(why);
  }
}

/** Settles to true once the tag has loaded and taken over the early calls, and
 *  to false as soon as it can't: its file didn't load, the agent is off, or
 *  this isn't one of its sites (`check()` says which, and what to change).
 *  With no tag on the page it waits until `timeoutMs` (20 s). */
export function ready(timeoutMs = 20000, w: Window & typeof globalThis = window): Promise<boolean> {
  // The queue's array is no sign: the tag keeps it when it takes over.
  const known = () => ((w as Marks).__insurgeDemoOff ? false : (w as Marks).__insurgeDemoLoaded === true || undefined);
  const now = known();
  if (now !== undefined) return Promise.resolve(now);
  return new Promise((done) => {
    const started = Date.now();
    const look = () => {
      const is = known();
      if (is !== undefined) return done(is);
      if (Date.now() - started >= timeoutMs) return done(false);
      w.setTimeout(look, 100);
    };
    look();
  });
}

/** Undoes what a call gave back: a take-away function, or (before the tag
 *  had loaded) a promise of one. Anything else is left alone. */
export function takeAway(result: unknown): void {
  if (typeof result === "function") {
    (result as () => void)();
  } else if (result && typeof (result as Promise<unknown>).then === "function") {
    (result as Promise<unknown>).then(
      (later) => { if (typeof later === "function") (later as () => void)(); },
      () => {},
    );
  }
}

/** A copy of a definition whose functions always call the newest one, so a
 *  page can register once and still have each function see its latest state.
 *  At any depth: a playbook step's `check` and `open`, a form's `get` and
 *  `set`, are followed like `execute`. Plain values (name, title, schema…)
 *  are taken as they are now. */
export function following<T extends object>(newest: { current: T }): T {
  return copy(newest.current, [], newest, new WeakSet()) as T;
}

/** Plain objects and arrays are walked; anything else (a node, a date, a
 *  class) is a value. */
function walked(value: unknown): value is Record<string, unknown> | unknown[] {
  if (Array.isArray(value)) return true;
  if (value === null || typeof value !== "object") return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function at(root: unknown, path: (string | number)[]): unknown {
  let here: unknown = root;
  for (const key of path) {
    if (here === null || typeof here !== "object") return undefined;
    here = (here as Record<string | number, unknown>)[key];
  }
  return here;
}

function copy(value: unknown, path: (string | number)[], newest: { current: unknown }, seen: WeakSet<object>): unknown {
  if (typeof value === "function") {
    const name = path.join(".");
    return function (this: unknown, ...args: unknown[]) {
      const fn = at(newest.current, path);
      if (typeof fn !== "function") throw new Error(`${name} is no longer there`);
      return (fn as (...a: unknown[]) => unknown).apply(this, args);
    };
  }
  if (!walked(value) || seen.has(value) || path.length > 8) return value;
  seen.add(value);
  if (Array.isArray(value)) return value.map((v, i) => copy(v, [...path, i], newest, seen));
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(value)) out[key] = copy(value[key], [...path, key], newest, seen);
  return out;
}
