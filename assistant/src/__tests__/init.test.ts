import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

// @ts-expect-error a plain script, with no types
import { besideComponent, findApp, init, withEnv, withImport } from "../../bin/init.mjs";

const TAG = "https://chat.example/embed/abc123.js";
const LAYOUT = 'import "./globals.css";\n\nexport default function Layout({ children }) {\n  return (\n    <html>\n      <body>{children}</body>\n    </html>\n  );\n}\n';
const MAIN = "import { createRoot } from 'react-dom/client'\nimport App from './App.tsx'\n\ncreateRoot(document.getElementById('root')!).render(<App />)\n";
const VITE_PAGE = '<body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body>';

function appWith(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), "init-"));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}
const pkg = (deps: Record<string, string>, more: object = {}) => JSON.stringify({ name: "shop", dependencies: deps, ...more });
const vite = (more: Record<string, string> = {}) => appWith({
  "package.json": pkg({ vite: "8" }, { scripts: { dev: "vite" } }), "tsconfig.json": "{}", "index.html": VITE_PAGE, "src/main.tsx": MAIN, ...more,
});

/** Runs it with our server played by `says`, and no package manager. */
async function run(dir: string, args: string[], says: Record<string, { status?: number; body: object }> = {}, tty = false) {
  const said: string[] = [], asked: { path: string; body: any }[] = [], ran: string[] = [];
  const answers: Record<string, { status?: number; body: object }> = {
    "/api/sandbox": { status: 201, body: { src: TAG, name: "shop", expires_at: 1798226147, replies_per_day: 50, claim_token: "t.0", claim_url: "https://hub.example/claim#t.0" } },
    ...says,
  };
  const exit = await init(args, {
    cwd: dir, tty,
    log: (line: string) => said.push(line), warn: (line: string) => said.push(line),
    verify: async (src: string, site: string) => ({ exit: 0, lines: [`✓ ${src} on ${site}`], problems: [] }),
    ask: async (url: URL, opts: { body: string }) => {
      asked.push({ path: url.pathname, body: JSON.parse(opts.body) });
      const { status = 200, body } = answers[url.pathname] ?? { status: 404, body: { detail: "gone" } };
      return { ok: status < 300, status, json: async () => body };
    },
    shell: async (command: string, rest: string[]) => { ran.push([command, ...rest].join(" ")); return 0; },
  });
  return { exit, said: said.join("\n"), asked, ran };
}
const has = (dir: string, path: string) => existsSync(join(dir, path));
const text = (dir: string, path: string) => readFileSync(join(dir, path), "utf8");

test("each kind of app: where the assistant goes", () => {
  const found = (files: Record<string, string>) => { const a = findApp(appWith(files)); return a && [a.way, a.into, a.own, a.env, a.port]; };
  const ts = { "tsconfig.json": "{}" };
  assert.deepEqual(found({ "package.json": pkg({ next: "16" }), ...ts, "app/layout.tsx": LAYOUT }),
    ["body", "app/layout.tsx", "app/insurge-assistant.tsx", "NEXT_PUBLIC_INSURGE_TAG", 3000]);
  assert.deepEqual(found({ "package.json": pkg({ next: "13" }), "src/app/layout.js": LAYOUT, "pages/a.js": "" })?.slice(0, 3),
    ["body", "src/app/layout.js", "src/app/insurge-assistant.jsx"]);
  assert.deepEqual(found({ "package.json": pkg({ next: "12" }), "src/pages/index.js": "" })?.slice(0, 3),
    ["page", "src/pages/_app.jsx", "src/components/insurge-assistant.jsx"]);
  assert.deepEqual(found({ "package.json": pkg({ vite: "8", vue: "3" }), "index.html": VITE_PAGE.replace("main.tsx", "main.js"), "src/main.js": "" }),
    ["import", "src/main.js", "src/insurge-assistant.js", "VITE_INSURGE_TAG", 5173]);
  assert.deepEqual(found({ "package.json": pkg({ vite: "8", "react-router": "7" }), ...ts, "app/root.tsx": LAYOUT })?.slice(0, 4),
    ["body", "app/root.tsx", "app/insurge-assistant.tsx", "VITE_INSURGE_TAG"]);
  assert.deepEqual(found({ "package.json": pkg({ "react-scripts": "5" }), "src/index.js": "" })?.slice(0, 4),
    ["import", "src/index.js", "src/insurge-assistant.js", "REACT_APP_INSURGE_TAG"]);
  assert.deepEqual(found({ "index.html": "<body></body>" })?.slice(0, 2), ["html", "index.html"]);
  assert.equal(found({ "package.json": pkg({ express: "5" }), "server.js": "" }), null);
});

test("the port the app runs on is read from its script, then its config", () => {
  const port = (dev: string, config = "") => findApp(appWith({ "package.json": pkg({ vite: "8" }, { scripts: { dev } }), "index.html": "<body></body>", "vite.config.ts": config })).port;
  assert.equal(port("vite --port 4000"), 4000);
  assert.equal(port("PORT=4100 vite"), 4100);
  assert.equal(port("vite", "export default { server: { host: true, port: 4200 } }"), 4200);
  assert.equal(port("vite", "export default { preview: { port: 4300 } }"), null);
});

test("our import goes after the last one, in the file's own style", () => {
  const long = "import {\n  a,\n  b,\n} from './x'\nimport './y.css'\n\nrun()\n";
  assert.equal(withImport(long, "", "./z"), "import {\n  a,\n  b,\n} from './x'\nimport './y.css'\nimport './z'\n\nrun()\n");
  assert.equal(withImport('import a from "a"; // why\nimport("later");\n', "{ B }", "./b"), 'import a from "a"; // why\nimport { B } from "./b";\nimport("later");\n');
  assert.equal(withImport('"use client";\nrun();\n', "", "./z"), '"use client";\nimport "./z";\nrun();\n');
  // Windows line endings.
  assert.ok(withImport('"use client";\r\nrun();\r\n', "", "./z").startsWith('"use client";\r\nimport "./z";'));
  assert.ok(withImport("import a from 'a';\r\nrun();\r\n", "", "./z").includes("'a';\nimport './z';\r\nrun();"));
});

test("in a pages/_app, beside the one Component it draws", () => {
  const alone = besideComponent("return <Component {...pageProps} />;");
  assert.match(alone, /return \(\s*<>\s*<Component \{\.\.\.pageProps\} \/>\s*<InsurgeAssistant \/>\s*<\/>\s*\);/);
  const among = besideComponent("return (<Store>\n<Component {...pageProps} />\n</Store>)");
  assert.ok(among.includes("<InsurgeAssistant />") && !among.includes("<>"));
  assert.equal(besideComponent("return getLayout(page)"), null);
});

test("the env file keeps every other line", () => {
  assert.equal(withEnv(null, "TAG", "a"), "TAG=a\n");
  assert.equal(withEnv("KEY=1", "TAG", "a$&"), "KEY=1\nTAG=a$&\n");
  assert.equal(withEnv("TAG=old\nKEY=1\n", "TAG", "new"), "TAG=new\nKEY=1\n");
});

test("a sandbox: made after the yes, kept for the next run, its link in no file of theirs", async () => {
  const dir = vite({ ".env.local": "KEY=1\n" });
  const first = await run(dir, ["--yes"]);
  assert.equal(first.exit, 0);
  assert.deepEqual(first.asked, [{ path: "/api/sandbox", body: { name: "shop" } }]);
  assert.match(first.ran[0], /^npm install @insurge-ai\/assistant@\^\d/);
  assert.equal(text(dir, ".env.local"), `KEY=1\nVITE_INSURGE_TAG=${TAG}\n`);
  assert.equal(text(dir, "src/main.tsx").split("./insurge-assistant").length, 2);
  assert.equal(text(dir, ".insurge/.gitignore"), "*\n");
  if (process.platform !== "win32") assert.equal(statSync(join(dir, ".insurge/sandbox.json")).mode & 0o777, 0o600);
  assert.ok(first.said.includes("https://hub.example/claim#t.0"));

  const before = text(dir, "src/main.tsx");
  const again = await run(dir, ["--yes"], { "/api/sandbox/look": { body: { src: TAG, expires_at: 1798226147, replies_per_day: 50 } } });
  assert.deepEqual(again.asked.map((a) => a.path), ["/api/sandbox/look"]);
  assert.equal(text(dir, "src/main.tsx"), before);
  // Its seven days are over: another one, in the same places.
  const later = await run(dir, ["--yes"]);
  assert.deepEqual(later.asked.map((a) => a.path), ["/api/sandbox/look", "/api/sandbox"]);
});

test("nothing is written without a yes, or when the server says no", async () => {
  const dir = vite();
  const clean = () => !has(dir, ".env.local") && !has(dir, ".insurge") && !has(dir, "src/insurge-assistant.ts") && text(dir, "src/main.tsx") === MAIN;
  const asked = await run(dir, []);
  assert.equal(asked.exit, 2);
  assert.deepEqual([asked.asked, asked.ran], [[], []]);
  assert.equal((await run(dir, ["--dry-run"])).exit, 0);
  const full = await run(dir, ["--yes"], { "/api/sandbox": { status: 429, body: { detail: "Try again in a while." } } });
  assert.equal(full.exit, 1);
  assert.ok(full.said.includes("Try again in a while."));
  assert.ok(clean());
});

test("an agent's own address: no sandbox, and the old address gives way", async () => {
  const dir = vite({ ".env.local": "VITE_INSURGE_TAG=https://chat.example/embed/old.js\n" });
  const done = await run(dir, [TAG, "--yes"]);
  assert.equal(done.exit, 0);
  assert.deepEqual(done.asked, []);
  assert.equal(text(dir, ".env.local"), `VITE_INSURGE_TAG=${TAG}\n`);
  assert.ok(!has(dir, ".insurge"));
});

test("a plain page: the tag goes in once, and a new address takes its place", async () => {
  const dir = appWith({ "index.html": "<html>\n  <body>\n    <h1>Hi</h1>\n  </body>\n</html>\n" });
  await run(dir, [TAG, "--yes"]);
  const page = text(dir, "index.html");
  assert.ok(page.indexOf("_q: []") < page.indexOf(TAG) && page.indexOf(TAG) < page.indexOf("</body>"));
  const next = TAG.replace("abc123", "def456");
  await run(dir, [next, "--yes"]);
  assert.equal(text(dir, "index.html"), page.replace(TAG, next));
});

test("what it can't place it leaves to them, and says so", async () => {
  const odd = LAYOUT.replace("<body>{children}</body>", "<Body>{children}</Body>");
  const dir = appWith({ "package.json": pkg({ next: "16" }), "app/layout.jsx": odd });
  const done = await run(dir, ["--yes"]);
  assert.equal(done.exit, 1);
  assert.equal(text(dir, "app/layout.jsx"), odd);
  assert.ok(done.said.includes("app/layout.jsx") && has(dir, "app/insurge-assistant.jsx"));
  const none = await run(appWith({ "main.py": "" }), ["--yes"]);
  assert.deepEqual([none.exit, none.asked], [1, []]);
});

test("--new: a whole small app in a new folder, never over one that is there", async () => {
  const dir = appWith({ "taken/a.txt": "mine" });
  const made = await run(dir, ["--new", "My Shop", "--yes"]);
  assert.equal(made.exit, 0);
  const { name, dependencies } = JSON.parse(text(dir, "My Shop/package.json"));
  assert.equal(name, "my-shop");
  assert.match(dependencies["@insurge-ai/assistant"], /^\^\d/);
  assert.equal(text(dir, "My Shop/.env.local"), `VITE_INSURGE_TAG=${TAG}\n`);
  assert.ok(has(dir, "My Shop/.gitignore") && !has(dir, "My Shop/_gitignore") && !has(dir, "My Shop/src/insurge-assistant.ts"));
  assert.equal((await run(dir, ["--new", "taken", "--yes"])).exit, 2);
});
