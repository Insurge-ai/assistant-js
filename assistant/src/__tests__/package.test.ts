import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

import { EARLY_CALLS } from "../index.ts";
// @ts-expect-error a plain script, with no types
import { distTag, wrongWith } from "../../scripts/check-release.mjs";

const root = join(import.meta.dirname, "..", "..");
const shared = dirname(createRequire(import.meta.url).resolve("@insurge-ai/page-types/package.json"));
const guide = readFileSync(join(shared, "README.md"), "utf8");
const skill = readFileSync(join(root, "skill", "SKILL.md"), "utf8");

test("the guide's early-call snippet holds the calls this package holds", () => {
  const snippet = guide.match(/"([a-zA-Z0-9 ]+)"\s*\.split\(" "\)/);
  assert.ok(snippet, "the guide has the snippet");
  assert.deepEqual(snippet[1].split(" ").sort(), [...EARLY_CALLS].sort());
});

test("the skill names the guide's sections as they are", () => {
  const sections = guide.match(/^## \d+\. /gm) ?? [];
  assert.ok(skill.includes(`(${sections.length} sections)`), `the guide has ${sections.length} numbered sections`);
});

test("the newest version in the changelog is the package's, and dated", () => {
  const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const changelog = readFileSync(join(root, "CHANGELOG.md"), "utf8");
  assert.equal(wrongWith(`assistant-v${version}`, version, changelog), "");
  const first = changelog.split("\n").find((line) => /^## \d/.test(line));
  assert.ok(first?.startsWith(`## ${version} `), `the first version listed is ${first}`);
});

test("a release is refused when its tag or changelog names another version", () => {
  const log = "# Changelog\n\n## Unreleased\n\n## 0.3.0 (2026-12-20)\n";
  assert.equal(wrongWith("assistant-v0.3.0", "0.3.0", log), "");
  assert.match(wrongWith("assistant-v0.3.1", "0.3.0", log), /the tag must be assistant-v0\.3\.0/);
  assert.match(wrongWith("v0.3.0", "0.3.0", log), /the tag must be/);
  assert.match(wrongWith("assistant-v0.3", "0.3", log), /has no "## 0\.3 /);
  assert.match(wrongWith("assistant-v0.3.1", "0.3.1", log), /move Unreleased/);
  assert.equal(distTag("0.3.0"), "latest");
  assert.equal(distTag("1.0.0-beta.1"), "next");
});
