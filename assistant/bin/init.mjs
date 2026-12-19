// npx @insurge-ai/assistant init: the assistant in the app in this folder.
//
//   init                    a sandbox to try: no sign-up, http://localhost only
//   init <the tag's src>    your own agent, from the dashboard's Install tab
//   init --new my-app       a small app to try it in, made in a new folder
//
// It says what it would do and waits for a yes. It writes one file of its own,
// adds it to your app in one line, and puts the tag's address in .env.local. An
// app it doesn't know is left alone, with what to paste.
import { spawn } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const PACKAGE = "@insurge-ai/assistant";
const SERVER = "https://api.insurgeai.com";
const DOCS = "https://docs.insurgeai.com/docs/developers/assistant";
const STARTERS = ["What can you do here?", "Show me around this page"];
const TEMPLATE = fileURLToPath(new URL("../template", import.meta.url));
/** What a second run needs to keep the same sandbox. Never committed. */
const KEPT = ".insurge/sandbox.json";

export const USAGE = `Usage: npx ${PACKAGE} init [the tag's address] [options]

  init                    a sandbox to try: no sign-up, http://localhost only, 7 days
  init <the tag's src>    your own agent, from the Insurge dashboard: the agent, then Install
  init --new <folder>     a small app to try it in

  --yes        don't ask, go ahead (what a script or a coding agent needs)
  --dry-run    say what it would do, and stop
  --name       your app's name, as the assistant will say it (from package.json when left out)
  --port       where your app runs while you build it, when it isn't found`;

const read = (file) => (existsSync(file) ? readFileSync(file, "utf8") : null);
const firstOf = (dir, names) => names.find((name) => existsSync(join(dir, name))) ?? null;
const inAny = (stem, exts) => exts.map((ext) => `${stem}.${ext}`);

// ── the app in this folder ──────────────────────────────────────────────

/** What is in `dir`, and how the assistant goes into it. Null: not an app we know. */
export function findApp(dir) {
  const pkg = JSON.parse(read(join(dir, "package.json")) ?? "null");
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
  const app = { dir, pkg, installed: PACKAGE in deps, port: portOf(dir, pkg) };
  const ts = existsSync(join(dir, "tsconfig.json"));
  const jsx = ts ? "tsx" : "jsx";
  if (deps.next) {
    const next = { ...app, env: "NEXT_PUBLIC_INSURGE_TAG", value: "process.env.NEXT_PUBLIC_INSURGE_TAG", port: app.port ?? 3000 };
    for (const base of ["", "src/"]) {
      const layout = firstOf(dir, inAny(`${base}app/layout`, ["tsx", "jsx", "js"]));
      if (layout) return { ...next, kind: "Next.js", way: "body", client: true, into: layout, own: `${base}app/insurge-assistant.${jsx}` };
    }
    for (const base of ["", "src/"]) {
      if (!existsSync(join(dir, base, "pages"))) continue;
      const into = firstOf(dir, inAny(`${base}pages/_app`, ["tsx", "jsx", "js"]));
      return { ...next, kind: "Next.js (pages)", way: "page", into: into ?? `${base}pages/_app.${jsx}`, own: `${base}components/insurge-assistant.${jsx}` };
    }
  }
  const vite = { env: "VITE_INSURGE_TAG", value: "import.meta.env.VITE_INSURGE_TAG", port: app.port ?? 5173 };
  const root = firstOf(dir, ["app/root.tsx", "app/root.jsx"]);
  if (root && deps.vite) return { ...app, ...vite, kind: "React Router", way: "body", into: root, own: `app/insurge-assistant.${jsx}` };
  const html = firstOf(dir, ["index.html", "public/index.html", "src/app.html"]);
  if (deps.vite && html === "index.html") {
    const entry = entryOf(read(join(dir, html)));
    if (entry && existsSync(join(dir, entry))) return { ...app, ...vite, kind: "Vite", way: "import", into: entry, own: beside(entry) };
  }
  if (deps["react-scripts"]) {
    const entry = firstOf(dir, inAny("src/index", ["tsx", "jsx", "ts", "js"]));
    if (entry) return { ...app, kind: "Create React App", way: "import", into: entry, own: beside(entry), env: "REACT_APP_INSURGE_TAG", value: "process.env.REACT_APP_INSURGE_TAG", port: app.port ?? 3000 };
  }
  if (html) return { ...app, kind: "an HTML page", way: "html", into: html, installed: true, port: app.port ?? null };
  return null;
}

const beside = (entry) => join(dirname(entry), `insurge-assistant.${/\.tsx?$/.test(entry) ? "ts" : "js"}`).split(sep).join("/");

/** The file a Vite page starts: <script type="module" src="/src/main.tsx">. */
function entryOf(html) {
  for (const [tag] of html.matchAll(/<script\b[^>]*>/gi)) {
    const src = /\btype=["']?module\b/i.test(tag) && tag.match(/\bsrc=["']([^"']+)["']/i)?.[1];
    if (src && !/^(https?:)?\/\//.test(src)) return src.replace(/^\.?\//, "").replace(/\?.*$/, "");
  }
  return null;
}

/** The port the app says it runs on while it is built. */
function portOf(dir, pkg) {
  const script = pkg?.scripts?.dev ?? pkg?.scripts?.start ?? "";
  const said = script.match(/(?:\bPORT=|\s-p[ =]?|--port[ =])(\d{2,5})\b/)?.[1];
  if (said) return Number(said);
  const config = firstOf(dir, inAny("vite.config", ["ts", "js", "mts", "mjs"]));
  const set = config && read(join(dir, config)).match(/\bserver\s*:\s*\{[^}]*?\bport\s*:\s*(\d{2,5})\b/)?.[1];
  return set ? Number(set) : null;
}

function managerOf(dir) {
  for (let at = resolve(dir); ; at = dirname(at)) {
    if (existsSync(join(at, "pnpm-lock.yaml"))) return "pnpm";
    if (existsSync(join(at, "yarn.lock"))) return "yarn";
    if (existsSync(join(at, "bun.lock")) || existsSync(join(at, "bun.lockb"))) return "bun";
    if (existsSync(join(at, "package-lock.json")) || dirname(at) === at) return "npm";
  }
}

// ── what is written ─────────────────────────────────────────────────────

const ABOUT = `// The Insurge assistant: its chat, at the side of every page.
// It answers from the page it sees. To let it do things in your app, give it your own functions:
// ${DOCS}/quickstart`;

const startersText = `[${STARTERS.map((s) => JSON.stringify(s)).join(", ")}]`;
const MATCH = 'look: "match", // your app\'s typeface, button colour and corners';

/** Our own file: a component where the app is drawn on the server too, else a
 *  module to import, which any UI library can. */
export function ownFile(app) {
  if (app.way === "import") {
    return `${ABOUT}
import { install } from "${PACKAGE}";

const tag = ${app.value}; // in .env.local

if (tag) {
  install({ src: tag }).panel({
    title: "Assistant",
    starters: ${startersText},
    ${MATCH}
  });
}
`;
  }
  return `${app.client ? '"use client";\n\n' : ""}${ABOUT}
import { AssistantProvider, usePanel } from "${PACKAGE}/react";

const tag = ${app.value}; // in .env.local

function Chat() {
  usePanel({
    title: "Assistant",
    starters: ${startersText},
    ${MATCH}
  });
  return null;
}

export function InsurgeAssistant() {
  if (!tag) return null;
  return (
    <AssistantProvider src={tag}>
      <Chat />
    </AssistantProvider>
  );
}
`;
}

/** `text` with `line` after its last import, in the file's own quotes and
 *  semicolons. Before everything but a directive when it imports nothing. */
export function withImport(text, what, from) {
  const imports = [...text.matchAll(/^import(?=[\s{*"'])[^;]*?["']([^"'\n]+)["'](?:[ \t]*with[ \t]*\{[^}]*\})?[ \t]*;?[ \t]*(?:\/\/.*)?$/gm)];
  const last = imports.at(-1);
  const quote = last && !last[0].includes('"') ? "'" : '"';
  const end = last && !/;[ \t]*(\/\/.*)?$/.test(last[0]) ? "" : ";";
  const line = `import ${what ? `${what} from ` : ""}${quote}${from}${quote}${end}`;
  if (last) {
    const at = last.index + last[0].length;
    return `${text.slice(0, at)}\n${line}${text.slice(at)}`;
  }
  const directive = text.match(/^\s*["']use [a-z]+["'];?[ \t]*\r?\n/)?.[0] ?? "";
  return `${directive}${line}\n${text.slice(directive.length)}`;
}

/** `text` with `what` just before its one </body>; null when there isn't one. */
export function beforeBodyEnds(text, what, last = false) {
  const at = text.lastIndexOf("</body>");
  if (at < 0 || (!last && text.indexOf("</body>") !== at)) return null;
  const lineStart = text.lastIndexOf("\n", at) + 1;
  const indent = text.slice(lineStart, at);
  if (indent.trim()) return text.slice(0, at) + what.replace(/\n/g, "") + text.slice(at);
  const inner = indent + (indent.includes("\t") ? "\t" : "  ");
  return `${text.slice(0, lineStart)}${what.split("\n").map((l) => inner + l).join("\n")}\n${text.slice(lineStart)}`;
}

/** `text` with ours beside the one <Component …/> of a pages/_app. */
export function besideComponent(text) {
  const found = [...text.matchAll(/<Component\b[^<>]*\/>/g)];
  if (found.length !== 1) return null;
  const { index, 0: tag } = found[0];
  const before = text.slice(0, index).trimEnd();
  const both = `${tag}\n      <InsurgeAssistant />`;
  // After a tag it is one of several already; after "return" or "=>" it is the only one.
  const among = before.endsWith(">") && !before.endsWith("=>");
  const alone = `<>\n      ${both}\n    </>`;
  const whole = among ? both : before.endsWith("(") ? alone : `(\n    ${alone}\n  )`;
  return text.slice(0, index) + whole + text.slice(index + tag.length);
}

const newPagesApp = (ts, from) => `${ts ? 'import type { AppProps } from "next/app";\n' : ""}import { InsurgeAssistant } from "${from}";

export default function App({ Component, pageProps }${ts ? ": AppProps" : ""}) {
  return (
    <>
      <Component {...pageProps} />
      <InsurgeAssistant />
    </>
  );
}
`;

const TAG_SRC = /(<script\b[^>]*\bsrc=["'])https?:\/\/[^"']+\/embed\/[^"'/]+\.js(["'])/i;

async function pageSnippet(src) {
  const { EARLY_CALLS } = await import("../dist/index.js");
  return `<!-- The Insurge assistant: its chat, at the side of the page. ${DOCS}/quickstart -->
<script>
  // Keeps the calls made before the tag has loaded.
  (function (w) {
    if (w.InsurgeDemo) return;
    var d = (w.InsurgeDemo = { _q: [] });
    ${JSON.stringify(EARLY_CALLS.join(" "))}.split(" ").forEach(function (m) {
      d[m] = function () {
        var a = arguments;
        return new Promise(function (done) { d._q.push([m, a, done]); });
      };
    });
  })(window);
  InsurgeDemo.panel({
    title: "Assistant",
    starters: ${startersText},
    ${MATCH}
  });
</script>
<script src="${src}" async></script>`;
}

/** The env file with our one line set, and every other line as it was. */
export function withEnv(text, name, value) {
  const line = `${name}=${value}`;
  const had = new RegExp(`^${name}=.*$`, "m");
  if (text && had.test(text)) return text.replace(had, () => line);
  return `${text ? text.replace(/\n*$/, "\n") : ""}${line}\n`;
}

/** What would change in the app: `[{ path, was, now, why }]`, and what is left
 *  for a person (`byHand`). `src` may not be known yet: a sandbox is made after the yes. */
export async function changesFor(app, src) {
  const changes = [];
  const byHand = [];
  const was = read(join(app.dir, app.into));
  const add = (path, before, now, why) => before !== now && changes.push({ path, was: before, now, why });
  const setEnv = () => {
    const env = read(join(app.dir, ".env.local"));
    add(".env.local", env, withEnv(env, app.env, src), app.env);
  };
  if (app.fresh) return setEnv(), { changes, byHand }; // the rest is in the template
  if (app.way === "html") {
    const now = TAG_SRC.test(was) ? was.replace(TAG_SRC, (_, a, b) => a + src + b) : beforeBodyEnds(was, await pageSnippet(src), true);
    if (now) add(app.into, was, now, "the tag, before </body>");
    else byHand.push(`${app.into} has no </body>. Put this at its end:\n\n${await pageSnippet(src)}`);
    return { changes, byHand };
  }
  if (!existsSync(join(app.dir, app.own))) add(app.own, null, ownFile(app), "the assistant and its chat panel");
  const path = relative(dirname(app.into), app.own).split(sep).join("/").replace(/\.\w+$/, "");
  const from = path.startsWith(".") ? path : `./${path}`;
  if (!was?.includes("insurge-assistant") && !was?.includes(PACKAGE)) {
    if (app.way === "import") add(app.into, was, withImport(was, "", from), "one import");
    else if (was === null) add(app.into, null, newPagesApp(app.into.endsWith("tsx"), from), "every page, with the assistant");
    else {
      const drawn = app.way === "body" ? beforeBodyEnds(was, "<InsurgeAssistant />") : besideComponent(was);
      if (drawn) add(app.into, was, withImport(drawn, "{ InsurgeAssistant }", from), app.way === "body" ? "<InsurgeAssistant /> before </body>" : "<InsurgeAssistant /> after <Component />");
      else byHand.push(`In ${app.into}, draw <InsurgeAssistant /> once, beside your page:\n\n  import { InsurgeAssistant } from "${from}";`);
    }
  }
  setEnv();
  return { changes, byHand };
}

// ── the sandbox ─────────────────────────────────────────────────────────

/** Ask our server. An Error in words when it says no. */
async function call(server, path, body, ask) {
  let answer;
  try {
    answer = await ask(new URL(path, server), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
  } catch (err) {
    throw new Error(`${new URL(server).host} couldn't be asked (${err?.cause?.code ?? err?.message ?? err}). Is this machine online?`);
  }
  const said = await answer.json().catch(() => null);
  if (answer.ok) return said;
  const why = said?.detail?.message ?? said?.detail;
  throw Object.assign(new Error(typeof why === "string" ? why : `${new URL(server).host} answered ${answer.status}.`), { status: answer.status });
}

/** The sandbox an earlier run made here, while it lives; else null. */
async function keptSandbox(dir, ask) {
  try {
    const kept = JSON.parse(read(join(dir, KEPT)) ?? "null");
    if (!kept?.claim_token) return null;
    return { ...kept, ...(await call(kept.server, "/api/sandbox/look", { token: kept.claim_token }, ask)) };
  } catch {
    return null;
  }
}

function keep(dir, box) {
  const file = join(dir, KEPT);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(join(dirname(file), ".gitignore"), "*\n");
  writeFileSync(file, JSON.stringify(box, null, 2) + "\n");
  chmodSync(file, 0o600); // its claim link is a key to it
}

// ── the command ─────────────────────────────────────────────────────────

function run(command, args, cwd) {
  return new Promise((done) => {
    const child = spawn(command, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
    child.on("error", () => done(1));
    child.on("close", (code) => done(code ?? 1));
  });
}

async function yes(question) {
  const ask = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return /^(y|yes|)$/i.test((await ask.question(`${question} (Y/n) `)).trim());
  } finally {
    ask.close();
  }
}

const day = (seconds) => new Date(seconds * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

/** @returns {Promise<0 | 1 | 2>} 0: done. 1: something stopped it. 2: nothing was changed; say it another way. */
export async function init(args, { verify, ask = fetch, log = console.log, warn = console.error, tty = process.stdin.isTTY, cwd = process.cwd(), shell = run } = {}) {
  let opts, given;
  try {
    ({ values: opts, positionals: given } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        yes: { type: "boolean", short: "y" }, "dry-run": { type: "boolean" }, help: { type: "boolean", short: "h" },
        new: { type: "string" }, name: { type: "string" }, port: { type: "string" }, server: { type: "string", default: SERVER },
      },
    }));
  } catch (err) {
    warn(`${err.message.split(". ")[0]}.\n\n${USAGE}`);
    return 2;
  }
  if (opts.help) return log(USAGE), 0;
  if (given.length > 1 || (opts.port && !/^\d{2,5}$/.test(opts.port))) return warn(USAGE), 2;
  const [src] = given;

  // The app: the one here, or a new one.
  const dir = opts.new ? resolve(cwd, opts.new) : cwd;
  let app;
  if (opts.new) {
    if (existsSync(dir) && readdirSync(dir).length) return warn(`${opts.new} is there already, with files in it. Give a new folder's name.`), 2;
    app = { ...findApp(TEMPLATE), dir, fresh: true, pkg: { name: basename(dir) } };
  } else {
    try {
      app = findApp(dir);
    } catch {
      return warn("The package.json here isn't valid JSON. Nothing was changed."), 1;
    }
  }
  if (!app) {
    warn(`No web app I know in this folder. I looked for Next.js, Vite, React Router, Create React App and an index.html.

  In your app's own folder, run this again.
  To try it in a small app:   npx ${PACKAGE} init --new my-app
  To add the tag by hand:     ${DOCS}/install`);
    return 1;
  }
  if (opts.port) app.port = Number(opts.port);
  const site = `http://localhost${app.port ? `:${app.port}` : ""}`;

  // Whose assistant: the address given, the sandbox kept here, or a new sandbox.
  let box = null;
  if (src) {
    const there = await verify(src, site, ask);
    if (there.exit === 2 || there.problems.some((p) => p.code === "unknown_code")) return warn(there.lines.join("\n")), 1;
  } else {
    box = await keptSandbox(dir, ask);
  }
  const name = opts.name ?? app.pkg?.name ?? basename(dir);

  const soon = src ?? box?.src ?? "https://…";
  const planned = app.fresh ? { changes: [], byHand: [] } : await changesFor(app, soon);
  const manager = app.fresh ? "npm" : managerOf(dir);
  const wide = Math.max(...planned.changes.map((c) => c.path.length), 0) + 2;
  const steps = [
    ...(!src ? [["assistant", box ? `the sandbox you have, until ${day(box.expires_at)}` : `a sandbox from ${new URL(opts.server).host}: no sign-up, http://localhost only, 7 days. It is told your app's name, "${name}"`]] : []),
    ...(app.fresh ? [["create", `${opts.new}/, a small orders app with the assistant in it`]] : []),
    ...(app.fresh || !app.installed ? [["install", app.fresh ? "its packages, with npm" : `${PACKAGE}, with ${manager}`]] : []),
    ...planned.changes.map((c) => [c.was === null ? "create" : "change", `${c.path.padEnd(wide)}${c.why}`]),
  ];
  log(`${app.fresh ? "A new app" : `${app.kind === "an HTML page" ? "An HTML page" : `A ${app.kind} app`}, "${name}"`}. This will:\n\n${steps.map(([what, how]) => `  ${what.padEnd(10)} ${how}`).join("\n") || "  change nothing: it is all in place"}\n`);
  if (opts["dry-run"]) return log("Nothing was changed (--dry-run)."), 0;
  if (!opts.yes) {
    if (!tty) return warn("Nothing was changed. Run it again with --yes to go ahead."), 2;
    if (!(await yes("Go ahead?"))) return log("Nothing was changed."), 2;
    log("");
  }

  // The server first: when it says no, nothing here has changed.
  if (!src && !box) {
    try {
      box = { ...(await call(opts.server, "/api/sandbox", { name }, ask)), server: opts.server };
    } catch (err) {
      return warn(`${err.message}\nNothing was changed.`), 1;
    }
  }
  if (app.fresh) {
    cpSync(TEMPLATE, dir, { recursive: true });
    renameSync(join(dir, "_gitignore"), join(dir, ".gitignore")); // npm leaves a .gitignore out of a package
    const file = join(dir, "package.json");
    const id = basename(dir).toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[._-]+/, "") || "app";
    const pkg = JSON.parse(read(file));
    writeFileSync(file, JSON.stringify({ ...pkg, name: id, dependencies: { ...pkg.dependencies, [PACKAGE]: `^${version()}` } }, null, 2) + "\n");
  }
  if (box) keep(dir, box);
  const { changes, byHand } = await changesFor(app, src ?? box.src);
  for (const { path, now } of changes) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), now);
    log(`✓ ${path}`);
  }
  let failed = "";
  if (app.fresh || !app.installed) {
    const what = app.fresh ? ["install"] : [manager === "npm" ? "install" : "add", `${PACKAGE}@^${version()}`];
    if (await shell(manager, what, dir)) failed = `${manager} ${what.join(" ")}`;
    else log(`✓ ${app.fresh ? "its packages" : PACKAGE}`);
  }

  // Will it show there?
  const { exit, lines } = await verify(src ?? box.src, site, ask);
  (exit ? warn : log)(lines.join("\n"));
  for (const left of byHand) warn(`\nLeft for you. ${left}`);
  if (failed) warn(`\nLeft for you: "${failed}" didn't work. Run it yourself to see why.`);

  const start = app.fresh ? `cd ${opts.new} && npm run dev` : app.pkg?.scripts?.dev ? `${manager} run dev` : app.pkg?.scripts?.start ? `${manager} start` : "";
  log(`\n${start ? `Start your app (${start})` : `Serve this folder (npx serve -l ${app.port ?? 3000})`} and open ${app.port ? site : "http://localhost:3000"}: the assistant is at the side.${start ? "" : " Opened as a file, it can't show."}`);
  if (box) {
    log(`
It is a sandbox: typing only, ${box.replies_per_day} questions a day, until ${day(box.expires_at)}.
To keep it, or to change what it says, claim it: ${box.claim_url}`);
  } else if (app.env) {
    log(`\nBefore you deploy, set ${app.env} there too: it is only in .env.local now.`);
  }
  log(`
Next, let it do something in your app: ${DOCS}/quickstart${app.way === "html" ? "" : `
For a coding agent: node_modules/${PACKAGE}/skill/SKILL.md`}`);
  return failed || byHand.length ? 1 : 0;
}

/** This package's own version: what was written was written for it. */
const version = () => JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
