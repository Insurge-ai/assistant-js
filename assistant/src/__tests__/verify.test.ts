import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// @ts-expect-error a plain script, with no types
import { verify } from "../../bin/insurge-assistant.mjs";

const TAG = "https://chat.example/embed/abc.js";
const answers = (state: object, seen: string[] = []) => async (url: URL) => {
  seen.push(String(url));
  return { ok: true, status: 200, json: async () => state };
};
const unlisted = { code: "site_not_listed", text: "Not one of its sites.", fix: "List it.", docs: "https://docs.example#site_not_listed", stops: true };

test("verify: 0 where the tag will work, and the site goes as an origin", async () => {
  const seen: string[] = [];
  const said = await verify(TAG, "https://app.example/login?next=1", answers({ on: true, problems: [] }, seen));
  assert.equal(said.exit, 0);
  assert.match(said.lines[0], /will work on https:\/\/app\.example\./);
  assert.equal(seen[0], TAG + "?check=json&origin=https%3A%2F%2Fapp.example");
});

test("verify: 1 with the fix where it won't, 0 for what only deserves a look", async () => {
  const no = await verify(TAG, "https://app.example", answers({ on: true, problems: [unlisted] }));
  assert.equal(no.exit, 1);
  assert.deepEqual(no.lines, ["✗ Not one of its sites.", "  Fix: List it.", "  https://docs.example#site_not_listed"]);
  const look = await verify(TAG, "https://app.example", answers({ on: true, problems: [{ ...unlisted, stops: false }] }));
  assert.equal(look.exit, 0);
  assert.match(look.lines.join("\n"), /^! Not one[\s\S]*✓ The tag is on/);
  assert.equal((await verify(TAG, "", answers({ on: false, why: "off" }))).exit, 1);
});

test("verify: 2 when it can't be asked, in words", async () => {
  assert.match((await verify("abc.js", "")).lines[0], /isn't an address/);
  assert.match((await verify("https://chat.example/", "")).lines[0], /isn't a tag's address/);
  assert.match((await verify(TAG, "app.example")).lines[0], /Give it whole/);
  const down = await verify(TAG, "", async () => { throw new TypeError("fetch failed", { cause: { code: "ECONNREFUSED" } }); });
  assert.deepEqual([down.exit, /ECONNREFUSED/.test(down.lines[0])], [2, true]);
  assert.equal((await verify(TAG, "", async () => ({ ok: false, status: 404 }))).exit, 2);
  assert.equal((await verify(TAG, "", answers({ on: null }))).exit, 2);
});

test("the command runs through the link npm makes, and says how to use it", () => {
  const link = join(mkdtempSync(join(tmpdir(), "insurge-bin-")), "insurge-assistant");
  symlinkSync(join(import.meta.dirname, "..", "..", "bin", "insurge-assistant.mjs"), link);
  assert.throws(() => execFileSync(process.execPath, [link], { stdio: "pipe" }), (err: any) => err.status === 2 && /Usage: npx/.test(String(err.stderr)));
});
